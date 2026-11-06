import { expect, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/test/**"],
  covers: ["command:test"],
} satisfies E2eHeader;

cliScenario(e2e, "test", (ctx) => {
  test("runs installed rules' fixtures on every linter they list", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "lintrules/lintrules/prefer-stub-env", "--yes"]).code).toBe(0);
    const r = ctx().lintrules(["test", "--offline"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain("ok: 2 of 2 rules pass");
  });

  test("fails and names the problem when a fixture no longer holds", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]).code).toBe(0);
    ctx().write("lint-rules/no-em-dash/fixtures/valid/extra.ts", 'export const a = "x \u2014 y";\n');
    const r = ctx().lintrules(["test", "no-em-dash", "--offline"]);
    expect(r.code).toBe(1);
    expect(r.stdout).toContain("unexpected report on line 1");
    expect(r.stderr).toContain("error: 1 of 1 rules failed their fixtures");
  });
});
