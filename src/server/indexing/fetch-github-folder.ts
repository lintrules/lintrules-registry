import { z } from "zod";
import { appError, type AppError } from "../result/app-error";
import { err, ok, type Result } from "../result/result";
import { githubGet } from "./github-get";

export const LIMITS = { rules: 100, filesPerRule: 200, fileBytes: 256 * 1024, ruleBytes: 1024 * 1024 } as const;

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Names every OS can write: the CLI installs these files on Windows too.
const UNSAFE_SEGMENT = /[<>:"|?*\\\u0000-\u001f]|^\.{1,2}$|^$|[. ]$/;
const FILE_MODES = new Set(["100644", "100755"]);
const BLOB_CONCURRENCY = 8;

const treeSchema = z.object({
  truncated: z.boolean(),
  tree: z.array(z.object({ path: z.string(), mode: z.string(), type: z.string(), sha: z.string(), size: z.number().optional() })),
});
const blobSchema = z.object({ content: z.string(), encoding: z.literal("base64") });

type Entry = z.infer<typeof treeSchema>["tree"][number];
type RuleFolder = { name: string; files: { path: string; content: string }[]; problems: string[] };

const entryProblem = (rel: string, e: Entry) => {
  if (e.mode === "120000") return `${rel}: is a symlink; a rule folder may hold only regular files`;
  if (e.type === "commit") return `${rel}: is a git submodule; a rule folder may hold only regular files`;
  if (rel.split("/").some((s) => UNSAFE_SEGMENT.test(s))) return `${rel}: is not a portable file name`;
  if (e.type === "blob" && !FILE_MODES.has(e.mode)) return `${rel}: has git mode ${e.mode}, which is not a regular file`;
  if (e.type === "blob" && (e.size ?? 0) > LIMITS.fileBytes) return `${rel}: is ${e.size} bytes, over the ${LIMITS.fileBytes} byte limit per file`;
  return null;
};

// Problems that stop a folder before any file is downloaded: links, odd names and sizes.
const shapeProblems = (name: string, entries: readonly Entry[]) => {
  const blobs = entries.filter((e) => e.type === "blob");
  const total = blobs.reduce((n, e) => n + (e.size ?? 0), 0);
  return [
    ...(KEBAB.test(name) ? [] : [`lint-rules/${name}: a rule folder's name must be kebab-case`]),
    ...entries.flatMap((e) => entryProblem(`lint-rules/${e.path}`, e) ?? []),
    ...(blobs.length > LIMITS.filesPerRule ? [`lint-rules/${name}: has ${blobs.length} files, over the ${LIMITS.filesPerRule} file limit`] : []),
    ...(total > LIMITS.ruleBytes ? [`lint-rules/${name}: is ${total} bytes, over the ${LIMITS.ruleBytes} byte limit per rule`] : []),
  ];
};

const readBlob = async (owner: string, repo: string, e: Entry): Promise<Result<{ path: string; content: string } | string, AppError>> => {
  const res = await githubGet(`/repos/${owner}/${repo}/git/blobs/${e.sha}`);
  if (!res.ok) return res;
  const blob = blobSchema.safeParse(res.value.body);
  if (res.value.status !== 200 || !blob.success) return ok(`lint-rules/${e.path}: GitHub could not send this file (${res.value.status})`);
  const bytes = Buffer.from(blob.data.content, "base64");
  const content = bytes.toString("utf8");
  if (!Buffer.from(content, "utf8").equals(bytes)) return ok(`lint-rules/${e.path}: is not UTF-8 text`);
  return ok({ path: e.path.slice(e.path.indexOf("/") + 1), content });
};

const inBatches = async <T, R>(entries: readonly T[], size: number, read: (entry: T) => Promise<R>): Promise<R[]> =>
  entries.length === 0 ? [] : [...(await Promise.all(entries.slice(0, size).map(read))), ...(await inBatches(entries.slice(size), size, read))];

const readFolder = async (owner: string, repo: string, name: string, entries: readonly Entry[]): Promise<Result<RuleFolder, AppError>> => {
  const problems = shapeProblems(name, entries);
  if (problems.length > 0) return ok({ name, files: [], problems });
  const read = await inBatches(
    entries.filter((e) => e.type === "blob"),
    BLOB_CONCURRENCY,
    (e) => readBlob(owner, repo, e),
  );
  const failed = read.find((r) => !r.ok);
  if (failed && !failed.ok) return failed;
  const values = read.flatMap((r) => (r.ok ? [r.value] : []));
  return ok({
    name,
    files: values.flatMap((v) => (typeof v === "string" ? [] : [v])),
    problems: values.flatMap((v) => (typeof v === "string" ? [v] : [])),
  });
};

// Every folder under lint-rules/ at one commit, read through git trees and blobs, so a commit is
// read exactly as it was pushed. Symlinks are refused by their git mode and never followed.
export const fetchRuleFolders = async (owner: string, repo: string, sha: string): Promise<Result<RuleFolder[], AppError>> => {
  const short = `${owner}/${repo}@${sha.slice(0, 7)}`;
  const res = await githubGet(`/repos/${owner}/${repo}/git/trees/${sha}:lint-rules?recursive=1`);
  if (!res.ok) return res;
  if (res.value.status === 404 || res.value.status === 422)
    return err(appError("NotFound", `${short} has no lint-rules/ folder.`, { fields: { remedy: ["put each rule in lint-rules/<rule-id>/ and push"] } }));
  const tree = treeSchema.safeParse(res.value.body);
  if (res.value.status !== 200 || !tree.success) return err(appError("Internal", `GitHub sent an unreadable tree for ${short}`, { unavailable: true }));
  if (tree.data.truncated) return err(appError("ValidationError", `${short} has too many files under lint-rules/ to index.`));
  const top = tree.data.tree.filter((e) => !e.path.includes("/"));
  const names = top.filter((e) => e.type === "tree").map((e) => e.path);
  if (names.length > LIMITS.rules) return err(appError("ValidationError", `${short} has ${names.length} rule folders; the registry indexes at most ${LIMITS.rules}.`));
  // A link or submodule where a rule folder would be is reported, not skipped, so it is never mistaken for a rule.
  const linked = top.flatMap((e) => (e.type !== "tree" && !FILE_MODES.has(e.mode) ? [{ name: e.path, files: [], problems: [entryProblem(`lint-rules/${e.path}`, e) ?? ""] }] : []));
  const folders: RuleFolder[] = [...linked];
  for (const name of names.toSorted()) {
    const folder = await readFolder(owner, repo, name, tree.data.tree.filter((e) => e.path.startsWith(`${name}/`)));
    if (!folder.ok) return folder;
    folders.push(folder.value);
  }
  return ok(folders);
};
