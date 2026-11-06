import { expect, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { fixtureRule } from "../_utils/fixture-repos";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/update/**", "packages/cli/src/commands/_utils/**", "src/server/api/routers/cli/**", "src/server/indexing/**"],
  covers: ["command:update"],
} satisfies E2eHeader;

cliScenario(e2e, "update", (ctx) => {
  test("re-indexes the default branch and moves to the version a new commit bumped", async () => {
    const { owner } = ctx();
    await ctx().push(owner, "garden", { files: fixtureRule("no-em-dash", "1.0.0") });
    expect(ctx().lintrules(["add", `${owner}/garden/no-em-dash`, "--yes", "--allow-unverified"]).code).toBe(0);
    const before = JSON.parse(ctx().read("lintrules.lock")).rules["no-em-dash"].hash;
    const sha = await ctx().push(owner, "garden", { files: fixtureRule("no-em-dash", "1.1.0") });
    const r = ctx().lintrules(["update", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain(`indexing ${owner}/garden@${sha.slice(0, 7)}`);
    expect(r.stdout).toContain(`no-em-dash: 1.0.0 → 1.1.0 from ${owner}/garden/no-em-dash`);
    expect(JSON.parse(ctx().read("lintrules.lock")).rules["no-em-dash"].hash).not.toBe(before);
    expect(r.stdout).toContain("ok: updated no-em-dash 1.0.0 → 1.1.0");
    expect(JSON.parse(ctx().read("lintrules.lock")).rules["no-em-dash"].version).toBe("1.1.0");
    expect(ctx().exists("lint-rules", "no-em-dash", "check.js")).toBe(true);
  });

  test("says when everything is current", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]).code).toBe(0);
    const r = ctx().lintrules(["update"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toBe("ok: no-em-dash@1.1.0 is up to date\n");
  });

  test("restores a rule whose files were edited", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]).code).toBe(0);
    ctx().write("lint-rules/no-em-dash/check.js", "function check(m) { return []; }\n");
    const r = ctx().lintrules(["update", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stderr).toContain("warning: lint-rules/no-em-dash changed since it was installed");
    expect(r.stdout).toContain("ok: restored no-em-dash@1.1.0");
    expect(ctx().read("lint-rules", "no-em-dash", "check.js")).toContain("DASH");
  });

  test("rejects a rule that is not installed", () => {
    const r = ctx().lintrules(["update", "nope"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("error: not installed: nope");
  });
});
