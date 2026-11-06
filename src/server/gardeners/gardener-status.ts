import type { PrismaClient } from "@prisma/client";
import { fromPromise } from "../result/from-promise";
import { githubUser } from "./github-user";

// Whether the owner a rule is planted from is a verified gardener, looked up by the numeric id its
// login points to right now. Any failure answers unverified, so the CLI asks twice rather than once.
export const gardenerStatus = async (db: PrismaClient, login: string) => {
  const user = await githubUser(login);
  if (!user.ok || !user.value) return { login, verified: false };
  const row = await fromPromise(db.gardener.findUnique({ where: { githubId: user.value.id }, select: { verifiedAt: true } }));
  return { login, verified: row.ok && row.value?.verifiedAt != null };
};
