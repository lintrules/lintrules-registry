import { errnoOf } from "../errors/cli-error.js";
import { field } from "../json/json-field.js";
import { parseJson } from "../json/parse-json.js";
import { err, ok, type Result } from "../errors/result.js";

type HttpFailure = { readonly kind: "dns" | "refused" | "timeout" | "tls" | "network"; readonly host: string; readonly detail: string };

const DEFAULT_TIMEOUT_MS = 15_000;

const classify = (e: unknown, host: string): HttpFailure => {
  const cause = field(e, "cause");
  const code = errnoOf(cause) ?? errnoOf(e) ?? "";
  const name = field(e, "name");
  const message = e instanceof Error ? e.message : String(e);
  const detail = code ? `${message} (${code})` : message;
  if (name === "TimeoutError" || name === "AbortError") return { kind: "timeout", host, detail };
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") return { kind: "dns", host, detail };
  if (code === "ECONNREFUSED") return { kind: "refused", host, detail };
  if (code.startsWith("CERT_") || code.includes("TLS") || code.includes("SSL")) return { kind: "tls", host, detail };
  return { kind: "network", host, detail };
};

const httpJson = async (
  url: string,
  init: { method?: "GET" | "POST"; headers?: Readonly<Record<string, string>>; body?: string; timeoutMs?: number } = {},
): Promise<Result<{ status: number; isOk: boolean; json: unknown; rawText: string }, HttpFailure>> => {
  const host = new URL(url).host;
  try {
    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers: init.headers ?? {},
      ...(init.body === undefined ? {} : { body: init.body }),
      signal: AbortSignal.timeout(init.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    const rawText = await res.text();
    const parsed = parseJson(rawText);
    return ok({ status: res.status, isOk: res.ok, json: parsed.ok ? parsed.value : null, rawText });
  } catch (e) {
    return err(classify(e, host));
  }
};

export { httpJson };
