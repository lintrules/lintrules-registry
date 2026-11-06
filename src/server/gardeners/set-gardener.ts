import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../registry/db-failure";
import { appError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";
import { githubUser } from "./github-user";

// Grants or revokes a login's badge, on the numeric id GitHub gives that login now. Running it twice
// changes nothing the second time: a grant keeps its first verifiedAt, a revoke keeps the row.
export const setGardener = async (db: PrismaClient, login: string, change: { verified: boolean; note: string }) => {
  const user = await githubUser(login.toLowerCase());
  if (!user.ok) return user;
  if (!user.value) return err(appError("NotFound", `GitHub has no user or org called ${login}`));
  const githubId = user.value.id;
  const before = await fromPromise(db.gardener.findUnique({ where: { githubId }, select: { verifiedAt: true, verifiedNote: true, login: true } }));
  if (!before.ok) return err(dbFailure(`read gardener ${githubId}`, before.error));
  const verifiedAt = change.verified ? (before.value?.verifiedAt ?? new Date()) : null;
  const saved = await fromPromise(
    db.gardener.upsert({
      where: { githubId },
      create: { githubId, login: user.value.login, verifiedAt, verifiedNote: change.note },
      update: { login: user.value.login, verifiedAt, verifiedNote: change.note },
      select: { githubId: true, login: true, verifiedAt: true, verifiedNote: true },
    }),
  );
  if (!saved.ok) return err(dbFailure(`save gardener ${githubId}`, saved.error));
  const changed =
    !before.value || (before.value.verifiedAt != null) !== change.verified || before.value.verifiedNote !== change.note || before.value.login !== user.value.login;
  return ok({ ...saved.value, changed });
};
