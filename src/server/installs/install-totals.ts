import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../registry/db-failure";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";

// Every rule whose Rule.installs differs from its InstallDay rows, with both numbers. `counted` sums
// every day; `settled` sums only days before `today`, which the sync must have copied by now.
export const installTotals = async (db: PrismaClient, today: Date) => {
  const [all, before, rules] = await Promise.all([
    fromPromise(db.installDay.groupBy({ by: ["ruleId"], _sum: { count: true } })),
    fromPromise(db.installDay.groupBy({ by: ["ruleId"], where: { day: { lt: today } }, _sum: { count: true } })),
    fromPromise(db.rule.findMany({ where: { OR: [{ installs: { gt: 0 } }, { installDays: { some: {} } }] }, select: { id: true, installs: true } })),
  ]);
  if (!all.ok) return err(dbFailure("sum installs", all.error));
  if (!before.ok) return err(dbFailure("sum installs", before.error));
  if (!rules.ok) return err(dbFailure("read install totals", rules.error));
  const counted = new Map(all.value.map((g) => [g.ruleId, g._sum.count ?? 0]));
  const settled = new Map(before.value.map((g) => [g.ruleId, g._sum.count ?? 0]));
  return ok(
    rules.value
      .map((r) => ({ id: r.id, installs: r.installs, counted: counted.get(r.id) ?? 0, settled: settled.get(r.id) ?? 0 }))
      .filter((r) => r.installs !== r.counted),
  );
};
