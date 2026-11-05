import { z } from "zod";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { parseJson } from "../../core/json/parse-json.js";
import { files } from "../../core/system/files.js";
import { projectPaths } from "./project-paths.js";

const lockSchema = z.object({
  lockfileVersion: z.literal(1),
  rules: z.record(z.string(), z.object({ source: z.string(), version: z.string(), hash: z.string() })),
});
type Lock = z.infer<typeof lockSchema>;

const EMPTY: Lock = { lockfileVersion: 1, rules: {} };
const REPAIR = "fix the JSON by hand, or delete lintrules.lock and run `lintrules add` again for each rule";

// lintrules.lock records where each vendored rule came from and the hash of its files.
const lockFile = {
  read: async (cwd: string): Promise<Result<Lock, CliError>> => {
    const path = projectPaths(cwd).lockPath;
    const text = await files.readTextIfExists(path);
    if (!text.ok) return err(files.toError(text.error, { code: "lock.read_failed", what: "could not read lintrules.lock", remedy: REPAIR }));
    if (text.value === null) return ok(EMPTY);
    const json = parseJson(text.value);
    const parsed = json.ok ? lockSchema.safeParse(json.value) : null;
    if (!parsed?.success) return err(cliErr("Fs", { code: "lock.invalid", what: "lintrules.lock is not a valid lock file", path, remedy: REPAIR }));
    return ok(parsed.data);
  },
  write: async (cwd: string, lock: Lock): Promise<Result<void, CliError>> => {
    const sorted = { ...lock, rules: Object.fromEntries(Object.entries(lock.rules).sort(([a], [b]) => (a < b ? -1 : 1))) };
    const written = await files.writeAtomic(projectPaths(cwd).lockPath, `${JSON.stringify(sorted, null, 2)}\n`);
    return written.ok
      ? ok(undefined)
      : err(files.toError(written.error, { code: "lock.write_failed", what: "could not write lintrules.lock", remedy: "check that the project folder is writable" }));
  },
};

export { lockFile };
