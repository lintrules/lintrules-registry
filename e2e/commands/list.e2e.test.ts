import { rmSync } from "node:fs";
import { expect, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/list/**", "packages/cli/src/commands/_utils/**"],
  covers: ["command:list"],
} satisfies E2eHeader;

cliScenario(e2e, "list", (ctx) => {
  test("reports each rule as ok, modified, or missing", () => {
    const added = ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "lintrules/lintrules/prefer-stub-env", "--yes"]);
    expect(added.code, added.stderr).toBe(0);
    ctx().write("lint-rules/no-em-dash/rule.yml", "rule:\n  kind: comment\n");
    rmSync(ctx().path("lint-rules", "prefer-stub-env"), { recursive: true });
    const r = ctx().lintrules(["list", "--json"]);
    expect(r.code, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout).map((x: { id: string; status: string }) => [x.id, x.status])).toEqual([
      ["no-em-dash", "modified"],
      ["prefer-stub-env", "missing"],
    ]);
    const human = ctx().lintrules(["list"]);
    expect(human.stderr).toContain("warning: no-em-dash@1.1.0  lintrules/lintrules/no-em-dash  (files changed since install)");
  });

  test("says when nothing is installed", () => {
    const r = ctx().lintrules(["list"]);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain("No rules installed.");
  });
});
