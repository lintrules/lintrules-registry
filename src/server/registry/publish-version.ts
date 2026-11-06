import type { Prisma, PrismaClient, VersionStatus } from "@prisma/client";
import { z } from "zod";
import { putRuleFiles } from "../blob/put-rule-files";
import { appError, type AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { parseJson } from "../result/parse-json";
import { err, ok, type Result } from "../result/result";
import { dbFailure } from "./db-failure";
import { ruleHash } from "./rule-hash";
import { ruleManifestSchema } from "./rule-manifest-schema";

type Version = {
  readonly owner: string;
  readonly repo: string;
  readonly name: string;
  readonly version: string;
  readonly files: readonly { path: string; content: string }[];
  readonly status: VersionStatus;
  readonly commitSha?: string;
  readonly checks?: Prisma.InputJsonValue;
  readonly problems?: readonly string[];
};

const storedManifestSchema = z.record(z.string(), z.json());

// Stores one version's files and row. A version that already exists is left exactly as it is,
// except a rejected one, which a later commit may replace.
export const publishVersion = async (db: PrismaClient, v: Version): Promise<Result<{ inserted: boolean }, AppError>> => {
  const ref = `${v.owner}/${v.repo}/${v.name}@${v.version}`;
  const raw = parseJson(v.files.find((f) => f.path === "lintrule.json")?.content ?? "");
  const stored = storedManifestSchema.safeParse(raw.ok ? raw.value : null);
  if (!stored.success || (v.status === "valid" && !ruleManifestSchema.safeParse(stored.data).success))
    return err(appError("ValidationError", `${ref} has no readable lintrule.json`));
  const blob = await putRuleFiles(v.files);
  if (!blob.ok) return blob;
  const row = {
    version: v.version,
    hash: ruleHash(v.files),
    manifest: stored.data,
    status: v.status,
    blobKey: blob.value.blobKey,
    commitSha: v.commitSha ?? null,
    problems: [...(v.problems ?? [])],
    ...(v.checks === undefined ? {} : { checks: v.checks }),
  };
  const written = await fromPromise(
    db.$transaction(async (tx) => {
      // ON CONFLICT DO NOTHING, unlike upsert, lets two indexers create the same publisher or rule at once.
      await tx.publisher.createMany({ data: [{ login: v.owner }], skipDuplicates: true });
      const publisher = await tx.publisher.findUniqueOrThrow({ where: { login: v.owner }, select: { id: true } });
      const key = { publisherId: publisher.id, repo: v.repo, name: v.name };
      await tx.rule.createMany({ data: [key], skipDuplicates: true });
      const rule = await tx.rule.findUniqueOrThrow({ where: { publisherId_repo_name: key }, select: { id: true } });
      const created = await tx.ruleVersion.createMany({ data: [{ ruleId: rule.id, ...row }], skipDuplicates: true });
      if (created.count > 0) return created;
      return tx.ruleVersion.updateMany({ where: { ruleId: rule.id, version: v.version, status: "rejected" }, data: row });
    }),
  );
  return written.ok ? ok({ inserted: written.value.count > 0 }) : err(dbFailure(`store ${ref}`, written.error));
};
