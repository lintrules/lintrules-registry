import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../../../../registry/db-failure";
import { appError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";
import { utcDay } from "./utc-day";

// 26 weeks, the contribution grid's width.
const DAYS = 182;
const DAY_MS = 86_400_000;

// Plants per UTC day for the last 26 weeks, today last, straight from InstallDay.
export const readRuleActivity = async (db: PrismaClient, ref: { owner: string; repo: string; rule: string }, now = new Date()) => {
  const start = utcDay(now, 1 - DAYS);
  const found = await fromPromise(
    db.rule.findFirst({
      where: { name: ref.rule, repo: ref.repo, publisher: { login: ref.owner }, versions: { some: { status: "valid" } } },
      select: { id: true, installDays: { where: { day: { gte: start } }, select: { day: true, count: true } } },
    }),
  );
  if (!found.ok) return err(dbFailure(`read the activity of ${ref.owner}/${ref.repo}/${ref.rule}`, found.error));
  if (!found.value) return err(appError("NotFound", `${ref.owner}/${ref.repo}/${ref.rule} is not in the registry.`));
  const earlier = await fromPromise(db.installDay.aggregate({ where: { ruleId: found.value.id, day: { lt: start } }, _sum: { count: true } }));
  if (!earlier.ok) return err(dbFailure("sum earlier installs", earlier.error));
  const counts = Array.from({ length: DAYS }, () => 0);
  for (const d of found.value.installDays) counts[Math.round((d.day.getTime() - start.getTime()) / DAY_MS)] = d.count;
  return ok({ start: start.toISOString().slice(0, 10), counts, before: earlier.value._sum.count ?? 0 });
};
