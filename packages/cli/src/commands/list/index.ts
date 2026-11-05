import { join } from "node:path";
import { listOptions } from "./list.options.js";
import { type CliError } from "../../core/errors/cli-error.js";
import { ok, type Result } from "../../core/errors/result.js";
import { files } from "../../core/system/files.js";
import { out } from "../../core/terminal/out.js";
import { lockFile } from "../_utils/lock-file.js";
import { projectPaths } from "../_utils/project-paths.js";
import { ruleFolder } from "../_utils/rule-files.js";

// "modified" means lint-rules/<id> no longer matches the hash recorded when it was installed.
const statusOf = async (dir: string, hash: string) => {
  if (!(await files.isDir(dir))) return "missing" as const;
  const read = await ruleFolder.read(dir);
  if (!read.ok) return "missing" as const;
  return ruleFolder.hash(read.value) === hash ? ("ok" as const) : ("modified" as const);
};

const list = listOptions.handle(async ({ json }, cwd: string): Promise<Result<void, CliError>> => {
  const lock = await lockFile.read(cwd);
  if (!lock.ok) return lock;
  const rows = [];
  for (const [id, entry] of Object.entries(lock.value.rules))
    rows.push({ id, ...entry, status: await statusOf(join(projectPaths(cwd).rulesDir, id), entry.hash) });

  if (json) {
    out.data(JSON.stringify(rows, null, 2));
    return ok(undefined);
  }
  if (rows.length === 0) {
    out.info("No rules installed. Add one with `lintrules add owner/name`.");
    return ok(undefined);
  }
  for (const r of rows) {
    const text = `${r.id}@${r.version}  ${r.source}`;
    if (r.status === "ok") out.success(text);
    else out.warn(`${text}  (${r.status === "modified" ? "files changed since install" : "folder missing"})`);
  }
  return ok(undefined);
});

export { list };
