import { expect, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/init/**"],
  covers: ["command:init"],
} satisfies E2eHeader;

cliScenario(e2e, "init", (ctx) => {
  test("creates lint-rules/ and an empty lock file", () => {
    const r = ctx().lintrules(["init"]);
    expect(r.code, r.stderr).toBe(0);
    expect(ctx().exists("lint-rules")).toBe(true);
    expect(JSON.parse(ctx().read("lintrules.lock"))).toEqual({ lockfileVersion: 1, rules: {} });
    expect(r.stderr).toContain("warning: no ESLint or Oxlint config found");
  });

  test("points at the configs it finds", () => {
    ctx().write("eslint.config.js", "export default [];\n");
    ctx().write("oxlint.config.ts", "export default {};\n");
    const r = ctx().lintrules(["init"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain('hint: in eslint.config.js, add lintrules.configs.installed("eslint")');
    expect(r.stdout).toContain('hint: in oxlint.config.ts, add the "@lintrules/eslint-plugin" JS plugin');
    expect(r.stderr).toBe("");
  });

  test("keeps an existing lock file", () => {
    expect(ctx().lintrules(["init"]).code).toBe(0);
    expect(ctx().lintrules(["add", "lintrules/lintrules/no-em-dash", "--yes"]).code).toBe(0);
    const before = ctx().read("lintrules.lock");
    expect(ctx().lintrules(["init"]).code).toBe(0);
    expect(ctx().read("lintrules.lock")).toBe(before);
  });
});
