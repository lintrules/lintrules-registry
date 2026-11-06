import { expect, inject, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/search/**", "src/server/search/**", "src/server/api/routers/cli/search-rules*"],
  covers: ["command:search"],
} satisfies E2eHeader;

const indexed = inject("searchNamespace") !== "";
const firstColumn = (stdout: string) => stdout.trim().split("\n").map((l) => l.split("\t")[0]);

cliScenario(e2e, "search", (ctx) => {
  test("puts the best match first, one tab-separated row per rule for pipes", () => {
    const r = ctx().lintrules(["search", "em", "dash"]);
    expect(r.code, r.stderr).toBe(0);
    expect(firstColumn(r.stdout)[0]).toBe("lintrules/no-em-dash");
    expect(r.stdout.split("\n")[0]).toBe("lintrules/no-em-dash\t0\t-\tNo em dash characters in strings, comments, or JSX text.");
  });

  test("matches the last word as a prefix while typing", () => {
    const r = ctx().lintrules(["search", "no-em-da"]);
    expect(r.code, r.stderr).toBe(0);
    expect(firstColumn(r.stdout)[0]).toBe("lintrules/no-em-dash");
  });

  test("filters by library", () => {
    const r = ctx().lintrules(["search", "--library", "vitest"]);
    expect(r.code, r.stderr).toBe(0);
    expect(firstColumn(r.stdout)).toEqual(["lintrules/prefer-stub-env"]);
  });

  test("prints JSON with what each rule is", () => {
    const r = ctx().lintrules(["search", "stub", "--json"]);
    expect(r.code, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual([
      expect.objectContaining({ owner: "lintrules", name: "prefer-stub-env", installs: 0, verified: false, fixKind: "fix", libraries: ["vitest"] }),
    ]);
  });

  test("says when nothing matches, with a hint, and exits 0", () => {
    const r = ctx().lintrules(["search", "zzzz"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain('No rules match "zzzz".');
    expect(r.stdout).toContain("hint: try fewer or shorter words");
  });

  test("asks for words or a filter", () => {
    const r = ctx().lintrules(["search"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("error: search needs words or a filter");
  });

  test.runIf(indexed)("forgives a typo through the index", () => {
    const r = ctx().lintrules(["search", "no-em-dsah"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("may miss typo matches");
    expect(firstColumn(r.stdout)[0]).toBe("lintrules/no-em-dash");
  });

  test.runIf(!indexed)("says results may be partial when Postgres answers", () => {
    const r = ctx().lintrules(["search", "em", "dash"]);
    expect(r.stderr).toContain("warning: the search index did not answer");
  });
});
