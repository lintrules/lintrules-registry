import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trpcResponse } from "../../_test/trpc-response.js";
import { callRegistry } from "./registry-api.js";

const rule = {
  owner: "lintrules",
  repo: "lintrules",
  sha: "a".repeat(40),
  indexed: true,
  rules: [
    {
      name: "no-em-dash",
      version: "1.1.0",
      hash: "sha256-x",
      manifest: { id: "no-em-dash", summary: "s", guards: "g", languages: ["TypeScript"], linters: ["eslint"], helpers: [], fixKind: "none", license: "MIT" },
      files: [{ path: "rule.yml", content: "rule: {}" }],
    },
  ],
  rejected: [],
  gardener: { login: "lintrules", verified: true },
};

describe("callRegistry", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("LINTRULES_REGISTRY_URL", "http://registry.test/");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    fetchMock.mockReset();
  });

  it("POSTs the superjson envelope and returns the parsed output", async () => {
    fetchMock.mockResolvedValueOnce(trpcResponse.ok(rule));
    const r = await callRegistry("resolveRule", { owner: "lintrules", repo: "lintrules", rule: "no-em-dash" });
    expect(r).toMatchObject({ ok: true, value: rule });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://registry.test/api/cli/trpc/resolveRule");
    expect(JSON.parse(String(init?.body))).toEqual({ json: { owner: "lintrules", repo: "lintrules", rule: "no-em-dash" } });
  });

  it("turns the server's NotFound into a typed error with its message", async () => {
    fetchMock.mockResolvedValueOnce(trpcResponse.error(404, "NOT_FOUND", { _tag: "NotFound", message: "lintrules/nope is not in the registry." }));
    const r = await callRegistry("resolveRule", { owner: "lintrules", repo: "lintrules", rule: "nope" });
    expect(r).toMatchObject({ ok: false, error: { _tag: "Upstream", code: "api.not_found", what: "lintrules/nope is not in the registry." } });
  });

  it("rejects a response that does not match the contract", async () => {
    fetchMock.mockResolvedValueOnce(trpcResponse.ok({ ...rule, rules: "not a list" }));
    const r = await callRegistry("resolveRule", { owner: "lintrules", repo: "lintrules", rule: "no-em-dash" });
    expect(r).toMatchObject({ ok: false, error: { _tag: "Contract", code: "api.unexpected_response" } });
  });

  it("names a refused connection", async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } }));
    const r = await callRegistry("resolveRule", { owner: "lintrules", repo: "lintrules", rule: "no-em-dash" });
    expect(r).toMatchObject({ ok: false, error: { _tag: "Network", code: "api.network_refused", why: "fetch failed (ECONNREFUSED)" } });
  });
});
