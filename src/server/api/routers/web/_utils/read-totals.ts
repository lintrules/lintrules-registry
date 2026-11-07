import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../../../../registry/db-failure";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";
import { utcDay } from "./utc-day";

// The three numbers under the home page's hero, each counted from its own table.
export const readTotals = async (db: PrismaClient, now = new Date()) => {
  const [week, rules, gardeners] = await Promise.all([
    fromPromise(db.installDay.aggregate({ where: { day: { gte: utcDay(now, -6) } }, _sum: { count: true } })),
    fromPromise(db.rule.count({ where: { versions: { some: { status: "valid" } } } })),
    fromPromise(db.gardener.count({ where: { verifiedAt: { not: null } } })),
  ]);
  if (!week.ok) return err(dbFailure("sum this week's installs", week.error));
  if (!rules.ok) return err(dbFailure("count rules", rules.error));
  if (!gardeners.ok) return err(dbFailure("count verified gardeners", gardeners.error));
  return ok({ plantedThisWeek: week.value._sum.count ?? 0, rules: rules.value, verifiedGardeners: gardeners.value });
};
