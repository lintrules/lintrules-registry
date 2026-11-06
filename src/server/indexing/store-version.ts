import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../registry/db-failure";
import { publishVersion } from "../registry/publish-version";
import { ruleHash } from "../registry/rule-hash";
import type { AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";

type Outcome = { status: "valid" | "rejected"; problems: string[] };
type Candidate = {
  readonly owner: string;
  readonly repo: string;
  readonly name: string;
  readonly version: string;
  readonly sha: string;
  readonly files: readonly { path: string; content: string }[];
  readonly problems: readonly string[];
  readonly checks: readonly { linter: string; passed: boolean }[];
};

const listed = (db: PrismaClient, c: Candidate) =>
  fromPromise(
    db.ruleVersion.findFirst({
      where: { version: c.version, rule: { name: c.name, repo: c.repo, publisher: { login: c.owner } } },
      select: { status: true, hash: true },
    }),
  );

// Records one rule folder's outcome at one commit. A valid version is immutable: the same files at a
// later commit are the same version, and different files under the same version number are refused.
export const storeVersion = async (db: PrismaClient, c: Candidate): Promise<Result<Outcome, AppError>> => {
  const ref = `${c.owner}/${c.repo}/${c.name}@${c.version}`;
  const hash = ruleHash(c.files);
  const conflict: Outcome = {
    status: "rejected",
    problems: [`lintrule.json: version ${c.version} is already listed with different files; raise "version" to publish this change`],
  };
  const before = await listed(db, c);
  if (!before.ok) return err(dbFailure(`look up ${ref}`, before.error));
  if (before.value?.status === "valid") return ok(before.value.hash === hash ? { status: "valid", problems: [] } : conflict);
  const status = c.problems.length === 0 ? "valid" : "rejected";
  const stored = await publishVersion(db, { ...c, status, commitSha: c.sha, checks: c.checks.map((x) => ({ ...x })), problems: c.problems });
  if (!stored.ok) return stored;
  // Two indexers can race on one version; whichever row landed is the answer for both.
  const after = await listed(db, c);
  if (!after.ok) return err(dbFailure(`look up ${ref}`, after.error));
  if (after.value?.status === "valid" && after.value.hash !== hash) return ok(conflict);
  return ok({ status, problems: [...c.problems] });
};
