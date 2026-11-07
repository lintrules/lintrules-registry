import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { dbFailure } from "../registry/db-failure";
import { appError, type AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { fetchRuleFolders } from "./fetch-github-folder";
import { publicRepo } from "./public-repo";
import { storeVersion } from "./store-version";
import { env } from "../../env";
import { openSandboxOxlint } from "./sandbox-oxlint";
import { validateVersion } from "./validate-version";

export const indexResultSchema = z.object({
  rule: z.string(),
  version: z.string().nullable(),
  status: z.enum(["valid", "rejected"]),
  problems: z.array(z.string()),
});
const storedResultsSchema = z.array(indexResultSchema);
type IndexResult = z.infer<typeof indexResultSchema>;

export const indexedResults = async (db: PrismaClient, owner: string, repo: string, sha: string): Promise<Result<IndexResult[] | null, AppError>> => {
  const row = await fromPromise(db.indexedCommit.findUnique({ where: { owner_repo_sha: { owner, repo, sha } }, select: { results: true } }));
  if (!row.ok) return err(dbFailure(`look up ${owner}/${repo}@${sha.slice(0, 7)}`, row.error));
  if (!row.value) return ok(null);
  const results = storedResultsSchema.safeParse(row.value.results);
  return results.success ? ok(results.data) : err(appError("Internal", `the stored results for ${owner}/${repo}@${sha.slice(0, 7)} are unreadable`));
};

const indexFolder = async (
  db: PrismaClient,
  at: { owner: string; repo: string; sha: string },
  folder: { name: string; files: { path: string; content: string }[]; problems: string[] },
  oxlint: ReturnType<typeof openSandboxOxlint> | null,
): Promise<Result<IndexResult, AppError>> => {
  const { owner, repo, sha } = at;
  const rejected = (version: string | null, problems: string[]) => ok({ rule: folder.name, version, status: "rejected" as const, problems });
  if (folder.problems.length > 0) return rejected(null, folder.problems);
  const validated = await validateVersion(folder.name, folder.files, oxlint);
  if (!validated.ok) return validated;
  const { version, problems, checks } = validated.value;
  if (version === null) return rejected(null, problems.length > 0 ? problems : ["lintrule.json: needs a semver version"]);
  const stored = await storeVersion(db, { owner, repo, name: folder.name, version, sha, files: folder.files, problems, checks });
  if (!stored.ok) return stored;
  return ok({ rule: folder.name, version, ...stored.value });
};

// Indexes every rule at one commit of a public repo, once. A commit already indexed answers from
// the database without calling GitHub; two callers racing on a new commit both do the work, and the
// version rows and the commit row each land once.
export const indexCommit = async (db: PrismaClient, owner: string, repo: string, sha: string): Promise<Result<{ results: IndexResult[]; indexedNow: boolean }, AppError>> => {
  const known = await indexedResults(db, owner, repo, sha);
  if (!known.ok) return known;
  if (known.value) return ok({ results: known.value, indexedNow: false });
  const visible = await publicRepo(owner, repo);
  if (!visible.ok) return visible;
  const folders = await fetchRuleFolders(owner, repo, sha);
  if (!folders.ok) return folders;
  if (folders.value.length === 0)
    return err(appError("NotFound", `${owner}/${repo}@${sha.slice(0, 7)} has no rules in lint-rules/.`, { fields: { remedy: ["put each rule in lint-rules/<rule-id>/ and push"] } }));
  // One sandbox serves every rule in the commit; it starts only if a rule reaches Oxlint.
  const oxlint = env.LINTRULES_OXLINT === "sandbox" ? openSandboxOxlint() : null;
  const results: IndexResult[] = [];
  const failures: AppError[] = [];
  for (const folder of folders.value) {
    const result = await indexFolder(db, { owner, repo, sha }, folder, oxlint);
    if (!result.ok) {
      failures.push(result.error);
      break;
    }
    results.push(result.value);
  }
  await oxlint?.close();
  if (failures[0]) return err(failures[0]);
  const recorded = await fromPromise(db.indexedCommit.createMany({ data: [{ owner, repo, sha, results }], skipDuplicates: true }));
  if (!recorded.ok) return err(dbFailure(`record ${owner}/${repo}@${sha.slice(0, 7)}`, recorded.error));
  return ok({ results, indexedNow: true });
};
