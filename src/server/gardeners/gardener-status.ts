import type { PrismaClient } from "@prisma/client";
import { fromPromise } from "../result/from-promise";
import { githubUser } from "./github-user";

// Whether the owner is a verified gardener, by the numeric id its login points to now; any failure
// answers unverified. It also keeps Gardener.login, which search reads, current: a renamed id takes
// its new login, and a row holding a login someone else now owns gives it up.
export const gardenerStatus = async (db: PrismaClient, login: string) => {
  const user = await githubUser(login);
  if (!user.ok || !user.value) return { login, verified: false };
  const githubId = user.value.id;
  const rows = await fromPromise(db.gardener.findMany({ where: { OR: [{ githubId }, { login }] }, select: { githubId: true, login: true, verifiedAt: true }, take: 2 }));
  if (!rows.ok) return { login, verified: false };
  const own = rows.value.find((r) => r.githubId === githubId);
  const stale = rows.value.filter((r) => r.githubId !== githubId);
  await Promise.all([
    ...(own && own.login !== login ? [fromPromise(db.gardener.update({ where: { githubId }, data: { login }, select: { githubId: true } }))] : []),
    ...stale.map((r) => fromPromise(db.gardener.update({ where: { githubId: r.githubId }, data: { login: `#${r.githubId}` }, select: { githubId: true } }))),
  ]);
  return { login, verified: own?.verifiedAt != null };
};
