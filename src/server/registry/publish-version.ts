import type { PrismaClient, VersionStatus } from "@prisma/client";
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
  readonly name: string;
  readonly version: string;
  readonly files: readonly { path: string; content: string }[];
  readonly status: VersionStatus;
};

const storedManifestSchema = z.record(z.string(), z.json());

// Stores one version's files and row. A version that already exists is left exactly as it is.
export const publishVersion = async (db: PrismaClient, v: Version): Promise<Result<{ inserted: boolean }, AppError>> => {
  const ref = `${v.owner}/${v.name}@${v.version}`;
  const raw = parseJson(v.files.find((f) => f.path === "lintrule.json")?.content ?? "");
  const stored = storedManifestSchema.safeParse(raw.ok ? raw.value : null);
  if (!stored.success || !ruleManifestSchema.safeParse(stored.data).success)
    return err(appError("ValidationError", `${ref} has no readable lintrule.json`));
  const blob = await putRuleFiles(v.files);
  if (!blob.ok) return blob;
  const written = await fromPromise(
    db.$transaction(async (tx) => {
      const publisher = await tx.publisher.upsert({ where: { login: v.owner }, create: { login: v.owner }, update: {}, select: { id: true } });
      const rule = await tx.rule.upsert({
        where: { publisherId_name: { publisherId: publisher.id, name: v.name } },
        create: { publisherId: publisher.id, name: v.name },
        update: {},
        select: { id: true },
      });
      return tx.ruleVersion.createMany({
        data: [{ ruleId: rule.id, version: v.version, hash: ruleHash(v.files), manifest: stored.data, status: v.status, blobKey: blob.value.blobKey }],
        skipDuplicates: true,
      });
    }),
  );
  return written.ok ? ok({ inserted: written.value.count > 0 }) : err(dbFailure(`store ${ref}`, written.error));
};
