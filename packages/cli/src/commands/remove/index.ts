import { join } from "node:path";
import { removeOptions } from "./remove.options.js";
import { type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { files } from "../../core/system/files.js";
import { out } from "../../core/terminal/out.js";
import { lockFile } from "../_utils/lock-file.js";
import { projectPaths } from "../_utils/project-paths.js";
import { unknownIds } from "../_utils/unknown-ids.js";

const remove = removeOptions.handle(async ({ ids }, cwd: string): Promise<Result<void, CliError>> => {
  const lock = await lockFile.read(cwd);
  if (!lock.ok) return lock;
  const known = unknownIds(ids, lock.value.rules);
  if (!known.ok) return known;
  for (const id of ids) {
    const removed = await files.remove(join(projectPaths(cwd).rulesDir, id));
    if (!removed.ok) return err(files.toError(removed.error, { code: "remove.failed", what: `could not remove lint-rules/${id}`, remedy: "check that the folder is writable" }));
    delete lock.value.rules[id];
  }
  const saved = await lockFile.write(cwd, lock.value);
  if (!saved.ok) return saved;
  for (const id of ids) out.success(`removed ${id}`);
  out.hint("remove any config lines that name these rules, such as exceptions");
  return ok(undefined);
});

export { remove };
