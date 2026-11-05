import { join } from "node:path";
import { initOptions } from "./init.options.js";
import { type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { files } from "../../core/system/files.js";
import { out } from "../../core/terminal/out.js";
import { lockFile } from "../_utils/lock-file.js";
import { projectPaths } from "../_utils/project-paths.js";

const ESLINT_CONFIGS = ["eslint.config.js", "eslint.config.mjs", "eslint.config.cjs", "eslint.config.ts"];
const OXLINT_CONFIGS = ["oxlint.config.ts", ".oxlintrc.json"];

const firstExisting = async (cwd: string, names: readonly string[]) => {
  for (const name of names) if (await files.exists(join(cwd, name))) return name;
  return null;
};

const init = initOptions.handle(async (_input, cwd: string): Promise<Result<void, CliError>> => {
  const { rulesDir, lockPath } = projectPaths(cwd);
  const made = await files.ensureDir(rulesDir);
  if (!made.ok) return err(files.toError(made.error, { code: "init.mkdir_failed", what: "could not create lint-rules/", remedy: "check that the project folder is writable" }));
  if (!(await files.exists(lockPath))) {
    const lock = await lockFile.read(cwd);
    if (!lock.ok) return lock;
    const written = await lockFile.write(cwd, lock.value);
    if (!written.ok) return written;
  }
  out.success("lint-rules/ and lintrules.lock are ready");

  const eslint = await firstExisting(cwd, ESLINT_CONFIGS);
  const oxlint = await firstExisting(cwd, OXLINT_CONFIGS);
  if (!eslint && !oxlint) out.warn("no ESLint or Oxlint config found in this folder");
  if (eslint) out.hint(`in ${eslint}, add lintrules.configs.installed("eslint") from "@lintrules/eslint-plugin"`);
  if (oxlint) out.hint(`in ${oxlint}, add the "@lintrules/eslint-plugin" JS plugin and spread lintrules.installedRules("oxlint")`);
  out.hint("install the plugin with: npm i -D @lintrules/eslint-plugin");
  return ok(undefined);
});

export { init };
