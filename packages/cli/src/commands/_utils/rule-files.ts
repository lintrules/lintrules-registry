import { isAbsolute, join, normalize, sep } from "node:path";
import { sha256Hex } from "../../core/system/sha256-hex.js";
import { files } from "../../core/system/files.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";

type RuleFile = { readonly path: string; readonly content: string };

// Same algorithm as the registry, so the CLI can check what arrived matches what was published.
const hash = (ruleFiles: readonly RuleFile[]): string =>
  `sha256-${sha256Hex([...ruleFiles].sort((a, b) => (a.path < b.path ? -1 : 1)).flatMap((f) => [`${f.path}\0`, `${f.content}\0`]))}`;

const isSafePath = (path: string) => {
  if (path.length === 0 || isAbsolute(path) || path.includes("\\") || path.includes("\0")) return false;
  return !normalize(path).split(sep).includes("..");
};

const read = async (dir: string): Promise<Result<RuleFile[], CliError>> => {
  const listed = await files.listFiles(dir);
  if (!listed.ok) return err(files.toError(listed.error, { code: "rule.read_failed", what: `could not read the rule folder ${dir}`, remedy: "check the path" }));
  const read: RuleFile[] = [];
  for (const path of listed.value) {
    const text = await files.readText(join(dir, path));
    if (!text.ok) return err(files.toError(text.error, { code: "rule.read_failed", what: `could not read ${path}`, remedy: "check the file's permissions" }));
    read.push({ path, content: text.value });
  }
  return ok(read);
};

// Replaces the folder's contents. A file path that would leave the folder is refused before anything is written.
const write = async (dir: string, ruleFiles: readonly RuleFile[]): Promise<Result<void, CliError>> => {
  const unsafe = ruleFiles.find((f) => !isSafePath(f.path));
  if (unsafe)
    return err(cliErr("Integrity", { code: "rule.unsafe_path", what: `the rule contains a file outside its folder: ${unsafe.path}`, remedy: "do not install this rule; report it to the registry" }));
  const removed = await files.remove(dir);
  if (!removed.ok) return err(files.toError(removed.error, { code: "rule.write_failed", what: `could not replace ${dir}`, remedy: "check that the folder is writable" }));
  for (const f of ruleFiles) {
    const written = await files.writeAtomic(join(dir, f.path), f.content);
    if (!written.ok) return err(files.toError(written.error, { code: "rule.write_failed", what: `could not write ${f.path}`, remedy: "check that the folder is writable" }));
  }
  return ok(undefined);
};

// A vendored rule's folder on disk: its files, and the hash the lock file records.
const ruleFolder = { hash, read, write };

export { ruleFolder };
