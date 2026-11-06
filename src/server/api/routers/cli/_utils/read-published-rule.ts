import type { PrismaClient } from "@prisma/client";
import { getRuleFiles } from "../../../../blob/get-rule-files";
import { dbFailure } from "../../../../registry/db-failure";
import { ruleManifestSchema } from "../../../../registry/rule-manifest-schema";
import { appError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";

const byVersion = (a: { version: string }, b: { version: string }) => {
  const [x, y] = [a, b].map((v) => v.version.split(/[.-]/).slice(0, 3).map(Number));
  return x![0]! - y![0]! || x![1]! - y![1]! || x![2]! - y![2]!;
};

// Only valid versions exist as far as the CLI is concerned; pending and rejected ones are never served.
export const readPublishedRule = async (db: PrismaClient, owner: string, name: string, version: string | undefined) => {
  const found = await fromPromise(
    db.rule.findFirst({
      where: { name, publisher: { login: owner } },
      select: { versions: { where: { status: "valid" }, select: { version: true, hash: true, manifest: true, blobKey: true } } },
    }),
  );
  if (!found.ok) return err(dbFailure(`look up ${owner}/${name}`, found.error));
  const versions = (found.value?.versions ?? []).toSorted(byVersion);
  const picked = version ? versions.find((v) => v.version === version) : versions.at(-1);
  if (!picked) {
    const known = versions.length ? ` Published versions: ${versions.map((v) => v.version).join(", ")}.` : "";
    return err(appError("NotFound", `${owner}/${name}${version ? `@${version}` : ""} is not in the registry.${known}`));
  }
  const manifest = ruleManifestSchema.safeParse(picked.manifest);
  if (!manifest.success) return err(appError("Internal", `${owner}/${name}@${picked.version} has an unreadable lintrule.json.`));
  const files = await getRuleFiles(picked.blobKey);
  if (!files.ok) return files;
  // A tampered blob is withheld: the CLI checks the files against the recorded hash, so an empty list
  // surfaces there as its own Integrity error and nothing is written.
  return ok({ owner, name, version: picked.version, hash: picked.hash, manifest: manifest.data, files: [...(files.value ?? [])] });
};
