import { expect, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/remove/**", "packages/cli/src/commands/_utils/**"],
  covers: ["command:remove"],
} satisfies E2eHeader;

cliScenario(e2e, "remove", (ctx) => {
  test("deletes the folder and the lock entry", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "lintrules/lintrules/prefer-stub-env", "--yes"]).code).toBe(0);
    const r = ctx().lintrules(["remove", "no-em-dash"]);
    expect(r.code, r.stderr).toBe(0);
    expect(ctx().exists("lint-rules", "no-em-dash")).toBe(false);
    expect(Object.keys(JSON.parse(ctx().read("lintrules.lock")).rules)).toEqual(["prefer-stub-env"]);
  });

  test("changes nothing when one id is unknown", () => {
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]).code).toBe(0);
    const r = ctx().lintrules(["remove", "no-em-dash", "nope"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("error: not installed: nope");
    expect(ctx().exists("lint-rules", "no-em-dash")).toBe(true);
  });
});
