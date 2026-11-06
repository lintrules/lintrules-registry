import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../registry/db-failure";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";

// Counts one install of each rule, once per project per rule per UTC day. The InstallPlant insert
// is the guard: only the call that inserts the row bumps InstallDay, so racing plants count once.
export const countPlant = async (db: PrismaClient, plant: { owner: string; repo: string; names: readonly string[]; project: string; now?: Date }) => {
  const day = new Date((plant.now ?? new Date()).toISOString().slice(0, 10));
  const rules = await fromPromise(
    db.rule.findMany({ where: { repo: plant.repo, name: { in: [...plant.names] }, publisher: { login: plant.owner } }, select: { id: true } }),
  );
  if (!rules.ok) return err(dbFailure(`count installs of ${plant.owner}/${plant.repo}`, rules.error));
  const counted = [];
  for (const { id: ruleId } of rules.value) {
    const fresh = await fromPromise(db.installPlant.createMany({ data: [{ ruleId, day, project: plant.project }], skipDuplicates: true }));
    if (!fresh.ok) return err(dbFailure(`count an install of ${plant.owner}/${plant.repo}`, fresh.error));
    if (fresh.value.count === 0) continue;
    const bumped = await fromPromise(
      db.installDay.upsert({ where: { ruleId_day: { ruleId, day } }, create: { ruleId, day, count: 1 }, update: { count: { increment: 1 } }, select: { count: true } }),
    );
    if (!bumped.ok) return err(dbFailure(`count an install of ${plant.owner}/${plant.repo}`, bumped.error));
    counted.push(ruleId);
  }
  return ok(counted.length);
};
