import { expect, inject, test } from "vitest";
import { fixtureRule, withFile } from "../_utils/fixture-repos";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/add/**", "packages/cli/src/commands/_utils/**", "packages/cli/src/clients/**", "src/server/api/routers/cli/**", "src/server/indexing/**", "src/server/gardeners/**", "src/server/installs/**"],
  covers: ["command:add"],
} satisfies E2eHeader;

const EM_DASH = "lint-rules/no-em-dash";

cliScenario(e2e, "add", (ctx) => {
  test("shows what a rule can touch and writes nothing without a yes", () => {
    const r = ctx().lintrules(["add", "lintrules/lintrules/no-em-dash"]);
    expect(r.code).toBe(2);
    expect(r.stdout).toContain("no-em-dash@1.1.0 from lintrules/lintrules/no-em-dash");
    expect(r.stdout).toContain("runs code: check.js, in a sandbox");
    expect(r.stderr).toContain("error: nobody is here to confirm the install");
    expect(r.stderr).toContain("fix: review the summary above, then rerun with --yes");
    expect(ctx().exists("lint-rules", "no-em-dash")).toBe(false);
    expect(ctx().exists("lintrules.lock")).toBe(false);
  });

  test("installs registry rules and records them in the lock file", () => {
    const r = ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "lintrules/lintrules/prefer-stub-env@1.1.0", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain("ok: installed no-em-dash@1.1.0 into lint-rules/no-em-dash");
    expect(ctx().read("lint-rules", "no-em-dash", "check.js")).toContain("function check");
    const lock = JSON.parse(ctx().read("lintrules.lock"));
    expect(lock.rules["prefer-stub-env"]).toMatchObject({ source: "lintrules/lintrules/prefer-stub-env", version: "1.1.0" });
    // The same hash on every OS, and the one the seeded registry served before R2.
    expect(lock.rules["no-em-dash"].hash).toBe("sha256-96b9825c4d772f219ee610b903158091923d9daac805981123a499f95c80664d");
  });

  test("plants a repo the registry has never seen, then skips indexing the second time", async () => {
    const sha = await ctx().push(ctx().owner, "garden", { files: [...fixtureRule("no-em-dash", "1.1.0"), ...fixtureRule("prefer-stub-env", "1.1.0")] });
    const first = ctx().lintrules(["add", `${ctx().owner}/garden`, "--yes", "--allow-unverified"]);
    expect(first.code, first.stderr).toBe(0);
    expect(first.stdout).toContain(`indexing ${ctx().owner}/garden@${sha.slice(0, 7)}`);
    expect(first.stdout.indexOf("indexing")).toBeLessThan(first.stdout.indexOf("runs code:"));
    expect(first.stdout).toContain("ok: installed no-em-dash@1.1.0 into lint-rules/no-em-dash");
    expect(first.stdout).toContain("ok: installed prefer-stub-env@1.1.0 into lint-rules/prefer-stub-env");
    expect(JSON.parse(ctx().read("lintrules.lock")).rules["no-em-dash"].source).toBe(`${ctx().owner}/garden/no-em-dash`);
    const again = ctx().lintrules(["add", `${ctx().owner}/garden/no-em-dash`]);
    expect(again.stdout).not.toContain("indexing");
    expect(again.stderr).toContain("error: no-em-dash is already installed");
  });

  test("lists a commit once when two adds plant it at the same time", async () => {
    await ctx().push(ctx().owner, "race", { files: fixtureRule("no-em-dash", "1.1.0") });
    const [a, b] = await Promise.all([ctx().lintrulesAsync(["add", `${ctx().owner}/race`]), ctx().lintrulesAsync(["add", `${ctx().owner}/race`])]);
    for (const r of [a, b]) {
      expect(r.code, r.stderr).toBe(2);
      expect(r.stdout).toContain(`no-em-dash@1.1.0 from ${ctx().owner}/race/no-em-dash`);
    }
    expect(ctx().lintrules(["add", `${ctx().owner}/race`, "--yes", "--allow-unverified"]).stdout).not.toContain("indexing");
  });

  test("prints the validator's report for a rule that fails its fixtures, and installs nothing", async () => {
    await ctx().push(ctx().owner, "weeds", { files: withFile(fixtureRule("no-em-dash", "1.1.0"), `${EM_DASH}/fixtures/invalid/quiet.ts`, 'export const a = "calm";\nexport const b = "still calm"; // expect\n') });
    const r = ctx().lintrules(["add", `${ctx().owner}/weeds/no-em-dash`, "--yes"]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain(`warning: ${ctx().owner}/weeds/no-em-dash@1.1.0 did not pass validation, so it is not listed`);
    expect(r.stdout).toContain("eslint: invalid/quiet.ts: expected a report on line 2, got none");
    expect(r.stdout).toContain("oxlint: invalid/quiet.ts: expected a report on line 2, got none");
    expect(r.stderr).toContain(`error: ${ctx().owner}/weeds/no-em-dash did not pass validation`);
    expect(ctx().exists("lint-rules")).toBe(false);
    expect(ctx().exists("lintrules.lock")).toBe(false);
  });

  test("rejects a check.js that never returns, on its CPU budget", async () => {
    await ctx().push(ctx().owner, "loop", { files: withFile(fixtureRule("no-em-dash", "1.1.0"), `${EM_DASH}/check.js`, "function check(matches) {\n  for (;;) {}\n}\n") });
    const started = Date.now();
    const r = ctx().lintrules(["add", `${ctx().owner}/loop/no-em-dash`, "--yes"]);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain("check.js ran past its 1000 ms budget");
    expect(Date.now() - started).toBeLessThan(30_000);
    expect(ctx().exists("lint-rules")).toBe(false);
  });

  test("refuses a rule folder holding a symlink", async () => {
    await ctx().push(ctx().owner, "links", { files: fixtureRule("no-em-dash", "1.1.0"), symlinks: [{ path: `${EM_DASH}/fixtures/valid/etc.ts`, target: "../../../../../etc/passwd" }] });
    const r = ctx().lintrules(["add", `${ctx().owner}/links/no-em-dash`, "--yes"]);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain("lint-rules/no-em-dash/fixtures/valid/etc.ts: is a symlink; a rule folder may hold only regular files");
    expect(ctx().exists("lint-rules")).toBe(false);
  });

  test("says a private or missing repo is not public", async () => {
    await ctx().push(ctx().owner, "secret", { files: fixtureRule("no-em-dash", "1.1.0"), private: true });
    for (const repo of ["secret", "missing"]) {
      const r = ctx().lintrules(["add", `${ctx().owner}/${repo}`, "--yes"]);
      expect(r.code).toBe(1);
      expect(r.stderr).toBe(`error: ${ctx().owner}/${repo} is not a public GitHub repo.\n  fix: check the owner and repo; the registry only lists rules from public repos\n`);
    }
  });

  test("asks a second yes for an owner who is not a verified gardener", async () => {
    await ctx().push(ctx().owner, "wild", { files: fixtureRule("no-em-dash", "1.1.0") });
    const warning = `warning: ${ctx().owner} is not a verified gardener`;
    const asked = ctx().lintrules(["add", `${ctx().owner}/wild`]);
    expect(asked.code).toBe(2);
    expect(asked.stderr).toContain(warning);
    expect(asked.stderr).toContain("fix: review the summary above, then rerun with --yes --allow-unverified");
    const yesOnly = ctx().lintrules(["add", `${ctx().owner}/wild`, "--yes"]);
    expect(yesOnly.code).toBe(2);
    expect(yesOnly.stderr).toContain(warning);
    expect(yesOnly.stderr).toContain(`error: ${ctx().owner} is not a verified gardener, and nobody is here to confirm`);
    expect(yesOnly.stderr).toContain("--allow-unverified");
    expect(ctx().exists("lint-rules")).toBe(false);
    expect(ctx().exists("lintrules.lock")).toBe(false);
    const allowed = ctx().lintrules(["add", `${ctx().owner}/wild`, "--yes", "--allow-unverified"]);
    expect(allowed.code, allowed.stderr).toBe(0);
    expect(allowed.stderr).toContain(warning);
    expect(allowed.stdout).toContain("ok: installed no-em-dash@1.1.0 into lint-rules/no-em-dash");
  });

  test("plants from the verified lintrules org without the warning", () => {
    const r = ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("verified gardener");
  });

  test("installs a rule from a local folder", () => {
    ctx().copyFixtureRule("lintrules", "no-em-dash", "1.1.0", "rules/house-dash");
    const r = ctx().lintrules(["add", "./rules/house-dash", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(JSON.parse(ctx().read("lintrules.lock")).rules["no-em-dash"].source).toBe("./rules/house-dash");
  });

  test("refuses a rule that is already installed", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]).code).toBe(0);
    const r = ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("error: no-em-dash is already installed from lintrules/lintrules/no-em-dash");
  });

  test("explains a rule the repo does not have", () => {
    const r = ctx().lintrules(["add", "lintrules/lintrules/nope", "--yes"]);
    expect(r.code).toBe(1);
    expect(r.stderr).toMatch(/^error: lintrules\/lintrules\/nope is not in the registry\. lintrules\/lintrules@[0-9a-f]{7} has these rules: no-em-dash, prefer-stub-env\.\n/);
  });

  test("rejects input that is not a rule", () => {
    for (const args of [["add"], ["add", "Bad Name"], ["add", "acme/rules/rule@latest"], ["add", "acme/rules@1.0.0"]]) {
      const r = ctx().lintrules(args);
      expect(r.code, args.join(" ")).toBe(2);
      expect(r.stderr).not.toMatch(/\n\s+at /);
    }
  });

  test("names the registry it could not reach, without a stack trace", () => {
    const r = ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"], { env: { LINTRULES_REGISTRY_URL: "http://127.0.0.1:9" } });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("error: could not reach the registry at 127.0.0.1:9");
    expect(r.stderr).not.toMatch(/\n\s+at /);
  });

  // The one test that reads github.com: it plants E2E_GITHUB_REPO through a registry signed in as
  // the lintrules GitHub App, and skips with the reason when that is not possible here.
  test("plants a real public repo from GitHub", async ({ skip }) => {
    const repo = process.env.E2E_GITHUB_REPO ?? "";
    if (!inject("githubRegistryUrl")) return skip("GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY and GITHUB_APP_INSTALLATION_ID are not set, so no registry reads real GitHub");
    if (!repo) return skip("E2E_GITHUB_REPO is not set");
    const found = await fetch(`https://api.github.com/repos/${repo}`, { headers: { "user-agent": "lintrules-e2e" } });
    if (found.status === 404) return skip(`E2E_GITHUB_REPO ${repo} does not exist or is not public; the operator creates it with one valid rule`);
    const r = ctx().lintrules(["add", repo, "--yes", "--allow-unverified"], { env: { LINTRULES_REGISTRY_URL: inject("githubRegistryUrl") } });
    if (r.stderr.includes("has no rule that passed validation") || r.stderr.includes("has no lint-rules/ folder")) return skip(`E2E_GITHUB_REPO ${repo} has no valid rule: ${r.stderr.trim()}`);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/ok: installed [a-z0-9-]+@\d+\.\d+\.\d+/);
  });
});
