import type { PrismaClient } from "@prisma/client";
import { byVersion } from "../../../../registry/by-version";
import { dbFailure } from "../../../../registry/db-failure";
import { appError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";

// A rule's valid versions, newest first. A rule with none is not in the registry, as resolveRule says.
export const findValidVersions = async (db: PrismaClient, ref: { owner: string; repo: string; rule: string }) => {
  const id = `${ref.owner}/${ref.repo}/${ref.rule}`;
  const found = await fromPromise(
    db.rule.findFirst({
      where: { name: ref.rule, repo: ref.repo, publisher: { login: ref.owner } },
      select: {
        installs: true,
        versions: { where: { status: "valid" }, select: { version: true, hash: true, manifest: true, blobKey: true, createdAt: true } },
      },
    }),
  );
  if (!found.ok) return err(dbFailure(`look up ${id}`, found.error));
  const versions = (found.value?.versions ?? []).toSorted(byVersion).reverse();
  if (!found.value || versions.length === 0) return err(appError("NotFound", `${id} is not in the registry.`));
  return ok({ installs: found.value.installs, versions });
};
