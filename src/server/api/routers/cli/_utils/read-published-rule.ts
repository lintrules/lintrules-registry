import type { PrismaClient } from "@prisma/client";
import { getRuleFiles } from "../../../../blob/get-rule-files";
import { dbFailure } from "../../../../registry/db-failure";
import { ruleManifestSchema } from "../../../../registry/rule-manifest-schema";
import { appError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";

// One valid version with its files, or null. Pending and rejected versions are never served.
export const readPublishedRule = async (db: PrismaClient, ref: { owner: string; repo: string; name: string; version: string }) => {
  const id = `${ref.owner}/${ref.repo}/${ref.name}@${ref.version}`;
  const found = await fromPromise(
    db.ruleVersion.findFirst({
      where: { version: ref.version, status: "valid", rule: { name: ref.name, repo: ref.repo, publisher: { login: ref.owner } } },
      select: { version: true, hash: true, manifest: true, blobKey: true },
    }),
  );
  if (!found.ok) return err(dbFailure(`look up ${id}`, found.error));
  if (!found.value) return ok(null);
  const manifest = ruleManifestSchema.safeParse(found.value.manifest);
  if (!manifest.success) return err(appError("Internal", `${id} has an unreadable lintrule.json.`));
  const files = await getRuleFiles(found.value.blobKey);
  if (!files.ok) return files;
  // A tampered blob is withheld: the CLI checks the files against the recorded hash, so an empty list
  // surfaces there as its own Integrity error and nothing is written.
  return ok({ name: ref.name, version: found.value.version, hash: found.value.hash, manifest: manifest.data, files: [...(files.value ?? [])] });
};
