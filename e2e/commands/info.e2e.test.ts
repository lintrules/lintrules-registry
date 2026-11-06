import { beforeAll, expect, test } from "vitest";
import { fixtureRule } from "../_utils/fixture-repos";
import type { E2eHeader } from "../_utils/header";
import { plantRepo } from "../_utils/plant-repo";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/info/**", "src/server/api/routers/cli/get-rule*", "src/server/api/routers/cli/_utils/**"],
  covers: ["command:info"],
} satisfies E2eHeader;

// Two commits, so the rule has two listed versions.
beforeAll(async () => {
  await plantRepo("info-e2e", "garden", { files: [...fixtureRule("no-em-dash", "1.0.0"), ...fixtureRule("prefer-stub-env", "1.1.0")] });
  await plantRepo("info-e2e", "garden", { files: [...fixtureRule("no-em-dash", "1.1.0"), ...fixtureRule("prefer-stub-env", "1.1.0")] });
});

cliScenario(e2e, "info", (ctx) => {
  test("prints the capability panel of the newest version", () => {
    const r = ctx().lintrules(["info", "info-e2e/garden/no-em-dash"]);
    expect(r.code, r.stderr).toBe(0);
    for (const line of [
      "info-e2e/garden/no-em-dash@1.1.0",
      "runs code: check.js, in a sandbox with no file, network or clock access",
      "helpers: none, it reads only the file's syntax",
      "linters: eslint, oxlint",
      "fix: none",
      "versions: 1.1.0, 1.0.0",
    ])
      expect(r.stdout).toContain(line);
    expect(ctx().exists("lint-rules")).toBe(false);
  });

  test("prints an older version when asked, and its fix kind", () => {
    expect(ctx().lintrules(["info", "info-e2e/garden/no-em-dash@1.0.0"]).stdout).toContain("runs code: no, pattern only");
    expect(ctx().lintrules(["info", "info-e2e/garden/prefer-stub-env"]).stdout).toContain("fix: rewrites code with --fix");
  });

  test("prints JSON", () => {
    const r = ctx().lintrules(["info", "info-e2e/garden/prefer-stub-env", "--json"]);
    expect(r.code, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ owner: "info-e2e", repo: "garden", rule: "prefer-stub-env", version: "1.1.0", manifest: { libraries: ["vitest"] } });
  });

  test("fails with exit 1 for a rule the registry does not have", () => {
    const r = ctx().lintrules(["info", "nobody/nothing/none"]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("error: nobody/nothing/none is not in the registry.");
  });

  test("refuses a local path or a whole repo with exit 2", () => {
    expect(ctx().lintrules(["info", "./rules/mine"]).code).toBe(2);
    const r = ctx().lintrules(["info", "info-e2e/garden"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("is not a registry rule");
  });
});
