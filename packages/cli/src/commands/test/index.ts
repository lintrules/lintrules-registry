import { join, resolve } from "node:path";
import { testOptions } from "./test.options.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { files } from "../../core/system/files.js";
import { out } from "../../core/terminal/out.js";
import { projectPaths } from "../_utils/project-paths.js";
import { parseRuleRef } from "../_utils/rule-ref.js";

const targetDirs = async (cwd: string, targets: readonly string[]): Promise<Result<string[], CliError>> => {
  const { rulesDir } = projectPaths(cwd);
  if (targets.length > 0)
    return ok(targets.map((t) => (parseRuleRef(t)?.kind === "path" ? resolve(cwd, t) : join(rulesDir, t))));
  const dirs = await files.listDirs(rulesDir);
  if (!dirs.ok) return err(files.toError(dirs.error, { code: "test.read_failed", what: "could not read lint-rules/", remedy: "run `lintrules init`" }));
  return ok(dirs.value.map((d) => join(rulesDir, d)));
};

// Runs each rule's fixtures on every linter it lists, through the same validator the registry uses.
const test = testOptions.handle(async ({ targets, offline }, cwd: string): Promise<Result<void, CliError>> => {
  const dirs = await targetDirs(cwd, targets);
  if (!dirs.ok) return dirs;
  if (dirs.value.length === 0) {
    out.info("No rules to test. Add one with `lintrules add owner/repo`.");
    return ok(undefined);
  }
  const { validateRule } = await import("@lintrules/validator");
  const failed = [];
  for (const dir of dirs.value) {
    const { id, problems } = await out.task(`testing ${dir}`, () => validateRule(dir, { offline }));
    if (problems.length === 0) {
      out.success(id);
      continue;
    }
    failed.push(id);
    out.warn(id);
    for (const p of problems) out.info(p, { indent: 1 });
  }
  if (failed.length > 0)
    return err(cliErr("Test", { code: "test.failed", what: `${failed.length} of ${dirs.value.length} rules failed their fixtures`, remedy: "fix the rules or fixtures listed above, then rerun `lintrules test`" }));
  out.success(`${dirs.value.length} of ${dirs.value.length} rules pass`);
  return ok(undefined);
});

export { test };
