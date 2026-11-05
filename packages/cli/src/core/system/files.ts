import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { cliErr, type CliError, type CliErrorCode } from "../errors/cli-error.js";
import { err, ok, type Result } from "../errors/result.js";
import { errnoOf } from "../errors/cli-error.js";

type FsFailure = { readonly path: string; readonly errno: string | undefined; readonly cause: unknown };

const attempt = async <T>(path: string, work: () => Promise<T>): Promise<Result<T, FsFailure>> => {
  try {
    return ok(await work());
  } catch (cause) {
    return err({ path, errno: errnoOf(cause), cause });
  }
};

const missingAs = <T>(r: Result<T, FsFailure>, fallback: T): Result<T, FsFailure> =>
  !r.ok && r.error.errno === "ENOENT" ? ok(fallback) : r;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const RENAME_RETRY_MS = [20, 50, 100, 200, 400, 800];

// Windows can hold a file open for a moment after it is written (antivirus, indexer); retry the rename.
const renameWithRetry = async (from: string, to: string): Promise<void> => {
  for (const delay of [...RENAME_RETRY_MS, -1]) {
    const r = await attempt(to, () => rename(from, to));
    if (r.ok) return;
    const busy = ["EPERM", "EACCES", "EBUSY"].includes(r.error.errno ?? "");
    if (process.platform !== "win32" || !busy || delay < 0) return Promise.reject(r.error.cause);
    await sleep(delay);
  }
};

const files = {
  toError: (f: FsFailure, fields: { code: CliErrorCode; what: string; remedy: string }): CliError =>
    cliErr("Fs", { ...fields, path: f.path, cause: f.cause }),
  readText: (path: string) => attempt(path, () => readFile(path, "utf8")),
  readTextIfExists: async (path: string): Promise<Result<string | null, FsFailure>> =>
    missingAs<string | null>(await attempt(path, () => readFile(path, "utf8")), null),
  exists: async (path: string) => (await attempt(path, () => stat(path))).ok,
  isDir: async (path: string) => {
    const r = await attempt(path, () => stat(path));
    return r.ok && r.value.isDirectory();
  },
  ensureDir: (path: string) => attempt(path, async () => void (await mkdir(path, { recursive: true }))),
  writeAtomic: (path: string, text: string) =>
    attempt(path, async () => {
      await mkdir(dirname(path), { recursive: true });
      const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(tmp, text);
      await renameWithRetry(tmp, path);
    }),
  remove: (path: string) => attempt(path, () => rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })),
  // Every file under root, as forward-slash paths relative to root, sorted.
  listFiles: async (root: string): Promise<Result<string[], FsFailure>> => {
    const r = await attempt(root, () => readdir(root, { recursive: true, withFileTypes: true }));
    if (!r.ok) return r;
    return ok(
      r.value
        .filter((d) => d.isFile())
        .map((d) => relative(root, join(d.parentPath, d.name)).split(sep).join("/"))
        .sort(),
    );
  },
  listDirs: async (root: string): Promise<Result<string[], FsFailure>> => {
    const r = missingAs(await attempt(root, () => readdir(root, { withFileTypes: true })), []);
    if (!r.ok) return r;
    return ok(r.value.filter((d) => d.isDirectory()).map((d) => d.name).sort());
  },
};

export { files };
