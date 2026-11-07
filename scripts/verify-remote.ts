import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

// `pnpm verify:remote --url <deploy url>`: checks a deployed registry the way a visitor and the CLI
// meet it. Previews behind Vercel protection need VERCEL_AUTOMATION_BYPASS_SECRET. With
// E2E_GITHUB_REPO set to a public repo, it also plants that repo with the built CLI and installs it.
const { values } = parseArgs({ options: { url: { type: "string" }, sha: { type: "string" } } });
const base = (values.url ?? "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(base)) {
  console.error("usage: pnpm verify:remote --url https://<deploy> [--sha <commit>]");
  process.exit(2);
}
const ROOT = join(import.meta.dirname, "..");
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
const headers: Record<string, string> = bypass ? { "x-vercel-protection-bypass": bypass } : {};

type Check = { name: string; ok: boolean; detail: string };
const checks: Check[] = [];
const check = (name: string, ok: boolean, detail: string) => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "ok" : "FAILED"}: ${name}: ${detail}`);
};

const timed = async (path: string, init: RequestInit = {}) => {
  const started = performance.now();
  const res = await fetch(`${base}${path}`, { ...init, redirect: "manual", headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  const body = await res.text();
  return { res, body, ms: Math.round(performance.now() - started) };
};

const health = await timed("/api/health");
// Vercel Authentication answers 401 to API calls and redirects page loads to its login.
if ([401, 403].includes(health.res.status) || (health.res.status === 302 && /vercel\.com\/(sso|login)/.test(health.res.headers.get("location") ?? ""))) {
  check("reach the deploy", false, `HTTP ${health.res.status}: the deploy is protected and VERCEL_AUTOMATION_BYPASS_SECRET is ${bypass ? "wrong" : "not set"}`);
} else {
  const sha = /"sha":"([^"]+)"/.exec(health.body)?.[1] ?? "none";
  check("GET /api/health", health.res.status === 200 && (!values.sha || sha === values.sha), `HTTP ${health.res.status}, sha ${sha}${values.sha ? `, expected ${values.sha}` : ""}, ${health.ms} ms`);

  const home = await timed("/");
  check("GET / renders", home.res.status === 200 && home.body.includes("</html>"), `HTTP ${home.res.status}, ${home.body.length} bytes, ${home.ms} ms`);
  const want = ["content-security-policy", "x-content-type-options", ...(base.startsWith("https:") ? ["strict-transport-security"] : [])];
  const missing = want.filter((h) => !home.res.headers.get(h));
  check("security headers on /", missing.length === 0, missing.length ? `missing ${missing.join(", ")}` : want.join(", "));

  const unknown = await timed("/api/cli/trpc/resolveRule", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ json: { owner: "lintrules", repo: "lintrules", rule: "no-such-rule-verify-remote" } }),
  });
  const answered = [200, 404].includes(unknown.res.status) && !unknown.body.includes("INTERNAL_SERVER_ERROR");
  check("resolveRule reaches the database", answered, `HTTP ${unknown.res.status} in ${unknown.ms} ms${answered ? "" : `: ${unknown.body.slice(0, 300)}`}`);

  const search = `/api/cli/trpc/searchRules?input=${encodeURIComponent(JSON.stringify({ json: { q: "no-em-dash", limit: 5 } }))}`;
  const first = await timed(search);
  const second = await timed(search);
  check("searchRules", first.res.status === 200, `HTTP ${first.res.status} in ${first.ms} ms, then ${second.ms} ms with x-vercel-cache ${second.res.headers.get("x-vercel-cache") ?? "absent"}`);

  const repo = process.env.E2E_GITHUB_REPO ?? "";
  const cli = join(ROOT, "packages", "cli", "dist", "bin.js");
  if (!repo) console.log("skip: plant and install: E2E_GITHUB_REPO is not set");
  else if (bypass) console.log("skip: plant and install: the CLI cannot send the protection bypass header, so it runs only against unprotected deploys");
  else {
    const project = mkdtempSync(join(tmpdir(), "lintrules-verify-remote-"));
    const run = (args: readonly string[]) =>
      spawnSync(process.execPath, [cli, ...args], { cwd: project, encoding: "utf8", env: { ...process.env, HOME: project, USERPROFILE: project, LINTRULES_REGISTRY_URL: base } });
    const added = run(["add", repo, "--yes", "--allow-unverified"]);
    check(`lintrules add ${repo}`, added.status === 0, (added.status === 0 ? added.stdout : added.stderr).trim().split("\n").slice(-2).join(" | "));
    const listed = run(["list"]);
    check("lintrules list after add", listed.status === 0, listed.stdout.trim().split("\n").slice(-2).join(" | "));
    rmSync(project, { recursive: true, force: true });
  }
}

const failed = checks.filter((c) => !c.ok);
console.log(`\npnpm verify:remote ${failed.length ? "FAILED" : "passed"} against ${base}: ${checks.length - failed.length} of ${checks.length} checks passed.`);
process.exitCode = failed.length ? 1 : 0;
