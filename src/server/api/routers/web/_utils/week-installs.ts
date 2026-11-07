import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../../../../registry/db-failure";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";
import { utcDay } from "./utc-day";

// Plants per rule over the last seven UTC days, today included, straight from InstallDay.
export const weekInstalls = async (db: PrismaClient, ruleIds: readonly string[], now: Date) => {
  if (ruleIds.length === 0) return ok(new Map<string, number>());
  const sums = await fromPromise(
    db.installDay.groupBy({ by: ["ruleId"], where: { ruleId: { in: [...ruleIds] }, day: { gte: utcDay(now, -6) } }, _sum: { count: true } }),
  );
  if (!sums.ok) return err(dbFailure("sum this week's installs", sums.error));
  return ok(new Map(sums.value.map((s) => [s.ruleId, s._sum.count ?? 0])));
};
