import { env } from "../../env";
import { appError, type AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { parseJson } from "../result/parse-json";
import { err, ok, type Result } from "../result/result";
import { githubToken } from "./github-token";

const TIMEOUT_MS = 15_000;

// Every GitHub call goes through here. A 404 is an answer (the repo, commit or path is not there);
// a rate limit, a timeout or a 5xx is GitHub being unavailable, which the CLI sees as a 503.
export const githubGet = async (path: string, accept = "application/vnd.github+json"): Promise<Result<{ status: number; body: unknown }, AppError>> => {
  const token = await githubToken();
  if (!token.ok) return token;
  const unavailable = (why: string, cause?: unknown) =>
    appError("Internal", `GitHub is unavailable (${why}), so the registry could not read the repo`, { cause, unavailable: true, fields: { remedy: ["retry in a minute"] } });
  const res = await fromPromise(
    fetch(`${env.GITHUB_API_URL}${path}`, {
      headers: {
        accept,
        "user-agent": "lintrules-registry",
        "x-github-api-version": "2022-11-28",
        ...(token.value ? { authorization: `token ${token.value}` } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  if (!res.ok) return err(unavailable("no answer", res.error));
  const { status, headers } = res.value;
  if ((status === 403 || status === 429) && headers.get("x-ratelimit-remaining") === "0") return err(unavailable("rate limited"));
  if (status >= 500) return err(unavailable(`it answered ${status}`));
  if (status === 401) return err(appError("Internal", "GitHub refused the lintrules app's token", { unavailable: true }));
  const text = await fromPromise(res.value.text());
  if (!text.ok) return err(unavailable("the answer was cut off", text.error));
  if (accept === "application/vnd.github.sha") return ok({ status, body: text.value.trim() });
  const body = parseJson(text.value);
  return ok({ status, body: body.ok ? body.value : null });
};
