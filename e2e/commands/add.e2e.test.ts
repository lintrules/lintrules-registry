import { expect, test } from "vitest";
import type { E2eHeader } from "../_utils/header";
import { cliScenario } from "../_utils/scenario";

export const e2e = {
  os: ["linux", "windows"],
  paths: ["packages/cli/src/commands/add/**", "packages/cli/src/commands/_utils/**", "packages/cli/src/clients/**", "src/server/api/routers/cli/**"],
  covers: ["command:add"],
} satisfies E2eHeader;

cliScenario(e2e, "add", (ctx) => {
  test("shows what a rule can touch and writes nothing without a yes", () => {
    const r = ctx().lintrules(["add", "lintrules/no-em-dash"]);
    expect(r.code).toBe(2);
    expect(r.stdout).toContain("no-em-dash@1.1.0 from lintrules/no-em-dash");
    expect(r.stdout).toContain("runs code: check.js, in a sandbox");
    expect(r.stderr).toContain("error: nobody is here to confirm the install");
    expect(r.stderr).toContain("fix: review the summary above, then rerun with --yes");
    expect(ctx().exists("lint-rules", "no-em-dash")).toBe(false);
    expect(ctx().exists("lintrules.lock")).toBe(false);
  });

  test("installs registry rules and records them in the lock file", () => {
    const r = ctx().lintrules(["add", "lintrules/no-em-dash", "lintrules/prefer-stub-env@1.1.0", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(r.stdout).toContain("ok: installed no-em-dash@1.1.0 into lint-rules/no-em-dash");
    expect(ctx().read("lint-rules", "no-em-dash", "check.js")).toContain("function check");
    const lock = JSON.parse(ctx().read("lintrules.lock"));
    expect(lock.rules["prefer-stub-env"]).toMatchObject({ source: "lintrules/prefer-stub-env", version: "1.1.0" });
    expect(lock.rules["no-em-dash"].hash).toMatch(/^sha256-[0-9a-f]{64}$/);
  });

  test("installs a rule from a local folder", () => {
    ctx().copyFixtureRule("lintrules", "no-em-dash", "1.1.0", "rules/house-dash");
    const r = ctx().lintrules(["add", "./rules/house-dash", "--yes"]);
    expect(r.code, r.stderr).toBe(0);
    expect(JSON.parse(ctx().read("lintrules.lock")).rules["no-em-dash"].source).toBe("./rules/house-dash");
  });

  test("refuses a rule that is already installed", () => {
    expect(ctx().lintrules(["add", "lintrules/no-em-dash", "--yes"]).code).toBe(0);
    const r = ctx().lintrules(["add", "lintrules/no-em-dash", "--yes"]);
    expect(r.code).toBe(2);
    expect(r.stderr).toContain("error: no-em-dash is already installed from lintrules/no-em-dash");
  });

  test("explains a rule the registry does not have", () => {
    const r = ctx().lintrules(["add", "lintrules/nope", "--yes"]);
    expect(r.code).toBe(1);
    expect(r.stderr).toBe("error: lintrules/nope is not in the registry.\n  fix: check the owner, rule name and version\n");
  });

  test("rejects input that is not a rule", () => {
    for (const args of [["add"], ["add", "Bad Name"], ["add", "acme/rule@latest"]]) {
      const r = ctx().lintrules(args);
      expect(r.code, args.join(" ")).toBe(2);
      expect(r.stderr).not.toMatch(/\n\s+at /);
    }
  });

  test("names the registry it could not reach, without a stack trace", () => {
    const r = ctx().lintrules(["add", "lintrules/no-em-dash", "--yes"], { env: { LINTRULES_REGISTRY_URL: "http://127.0.0.1:9" } });
    expect(r.code).toBe(1);
    expect(r.stderr).toContain("error: could not reach the registry at 127.0.0.1:9");
    expect(r.stderr).not.toMatch(/\n\s+at /);
  });
});
