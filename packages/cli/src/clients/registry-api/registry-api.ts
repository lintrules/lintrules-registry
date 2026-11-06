import type { z } from "zod";
import { procedures } from "../../_generated/contract/procedures.gen.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { field } from "../../core/json/json-field.js";
import { cliVersion } from "../../core/system/cli-version.js";
import { httpJson } from "../../core/system/http.js";
import { networkRemedy } from "../../core/system/network-remedy.js";
import { fromWire } from "./from-wire.js";
import { registryUrl } from "./registry-url.js";

type Procedures = typeof procedures;
type Name = keyof Procedures;

const DEFAULT_TIMEOUT_MS = 15_000;
const UPDATE_REMEDY = "update lintrules (npm i -g lintrules) and retry";

const upstream = (status: number, error: unknown): CliError => {
  const body = field(error, "data");
  const appError = field(body, "appError");
  const message = field(appError, "message");
  const remedy = field(field(appError, "fields"), "remedy");
  const what = typeof message === "string" ? message : `the registry answered ${status}`;
  const fix = Array.isArray(remedy) && typeof remedy[0] === "string" ? remedy[0] : undefined;
  const base = { what, httpStatus: status };
  switch (field(appError, "_tag") ?? field(body, "code")) {
    case "NotFound":
    case "NOT_FOUND":
      return cliErr("Upstream", { ...base, code: "api.not_found", remedy: fix ?? "check the owner, rule name and version" });
    case "ValidationError":
    case "BAD_REQUEST":
      return cliErr("Upstream", { ...base, code: "api.invalid_input", remedy: fix ?? "check the rule name and version" });
    default:
      return cliErr("Upstream", { ...base, code: "api.server_error", remedy: fix ?? "retry in a minute" });
  }
};

// Every registry call goes through here: the input is checked against the generated contract, every
// failure becomes a CliError, and the output is parsed before anyone reads it. A `cacheable` call is a
// GET with the input in the URL, so the CDN can answer it; everything else is a POST.
const callRegistry = async <N extends Name>(
  name: N,
  input: z.input<Procedures[N]["input"]>,
  opts: { timeoutMs?: number; cacheable?: boolean } = {},
): Promise<Result<z.output<Procedures[N]["output"]>, CliError>> => {
  const envelope = JSON.stringify({ json: input });
  const url = `${registryUrl()}/api/cli/trpc/${name}`;
  const headers = { "x-lintrules-cli-version": cliVersion };
  const res = await httpJson(
    opts.cacheable ? `${url}?input=${encodeURIComponent(envelope)}` : url,
    opts.cacheable
      ? { method: "GET", headers, timeoutMs: opts.timeoutMs ?? DEFAULT_TIMEOUT_MS }
      : { method: "POST", headers: { ...headers, "content-type": "application/json" }, body: envelope, timeoutMs: opts.timeoutMs ?? DEFAULT_TIMEOUT_MS },
  );
  if (!res.ok) {
    const remedy = networkRemedy(res.error);
    const base = { what: `could not reach the registry at ${res.error.host}`, why: res.error.detail, remedy };
    switch (res.error.kind) {
      case "dns":
        return err(cliErr("Network", { ...base, code: "api.network_dns" }));
      case "refused":
        return err(cliErr("Network", { ...base, code: "api.network_refused" }));
      case "timeout":
        return err(cliErr("Network", { ...base, code: "api.network_timeout" }));
      case "tls":
        return err(cliErr("Network", { ...base, code: "api.network_tls" }));
      case "network":
        return err(cliErr("Network", { ...base, code: "api.network_error" }));
    }
  }
  const { status, isOk, json, rawText } = res.value;
  if (!isOk) {
    const error = fromWire(field(json, "error"));
    if (typeof field(field(error, "data"), "code") === "string") return err(upstream(status, error));
    return err(
      cliErr("Upstream", { code: "api.http_error", what: `the registry answered ${status}`, why: rawText.slice(0, 200), remedy: "retry in a minute" }),
    );
  }
  const parsed = procedures[name].output.safeParse(fromWire(field(field(json, "result"), "data")));
  if (!parsed.success)
    return err(
      cliErr("Contract", {
        code: "api.unexpected_response",
        what: "the registry sent a response this version of lintrules does not understand",
        why: parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
        remedy: UPDATE_REMEDY,
      }),
    );
  return ok(parsed.data as z.output<Procedures[N]["output"]>);
};

export { callRegistry };
