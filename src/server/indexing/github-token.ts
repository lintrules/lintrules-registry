import { createSign } from "node:crypto";
import { z } from "zod";
import { env } from "../../env";
import { appError, type AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";

const REFRESH_MARGIN_MS = 5 * 60_000;
const tokenSchema = z.object({ token: z.string().min(1), expires_at: z.string() });
const cache: { token: string | null; expiresAt: number } = { token: null, expiresAt: 0 };

const base64url = (text: string) => Buffer.from(text).toString("base64url");

// A GitHub App proves itself with a JWT signed by its private key, valid for at most 10 minutes.
const appJwt = (appId: string, privateKey: string) => {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${base64url(JSON.stringify({ iat: now - 60, exp: now + 540, iss: appId }))}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(privateKey.replaceAll("\\n", "\n"), "base64url");
  return `${unsigned}.${signature}`;
};

// The installation token the registry reads public repos with, or null when the app is not configured.
// It lasts an hour; one is kept per process and swapped five minutes before it expires.
export const githubToken = async (): Promise<Result<string | null, AppError>> => {
  const { GITHUB_APP_ID: appId, GITHUB_APP_PRIVATE_KEY: privateKey, GITHUB_APP_INSTALLATION_ID: installationId } = env;
  if (!appId || !privateKey || !installationId) return ok(null);
  if (cache.token && Date.now() < cache.expiresAt - REFRESH_MARGIN_MS) return ok(cache.token);
  const failed = (cause: unknown) => appError("Internal", "the registry could not sign in to GitHub as the lintrules app", { cause, unavailable: true });
  const res = await fromPromise(
    fetch(`${env.GITHUB_API_URL}/app/installations/${installationId}/access_tokens`, {
      method: "POST",
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${appJwt(appId, privateKey)}`, "user-agent": "lintrules-registry" },
      signal: AbortSignal.timeout(10_000),
    }),
  );
  if (!res.ok) return err(failed(res.error));
  const body = await fromPromise(res.value.json());
  const parsed = tokenSchema.safeParse(body.ok ? body.value : null);
  if (!res.value.ok || !parsed.success) return err(failed(`GitHub answered ${res.value.status}`));
  cache.token = parsed.data.token;
  cache.expiresAt = Date.parse(parsed.data.expires_at);
  return ok(parsed.data.token);
};
