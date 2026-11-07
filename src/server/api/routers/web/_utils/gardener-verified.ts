import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../../../../registry/db-failure";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";

// Whether the GitHub id that last answered to this login holds a badge, as search reads it.
export const gardenerVerified = async (db: PrismaClient, login: string) => {
  const found = await fromPromise(db.gardener.findFirst({ where: { login, verifiedAt: { not: null } }, select: { githubId: true } }));
  if (!found.ok) return err(dbFailure(`look up the gardener ${login}`, found.error));
  return ok(found.value !== null);
};
