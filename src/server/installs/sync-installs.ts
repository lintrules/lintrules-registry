import type { PrismaClient } from "@prisma/client";
import { dbFailure } from "../registry/db-failure";
import type { AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { listedRules } from "../search/listed-rules";
import { searchFailure } from "../search/search-failure";
import { searchSchema } from "../search/search-schema";
import type { searchNamespace } from "../search/turbopuffer";
import { toSearchRow } from "../search/to-search-row";
import { installTotals } from "./install-totals";

type Namespace = NonNullable<ReturnType<typeof searchNamespace>>;

const PAGE = 1000;

// The 15-minute install sync: copies each changed rule's InstallDay total into Rule.installs, then
// upserts those rules into the search index in one batch per 1000. Plants never write to the index
// themselves. Running it twice changes nothing the second time.
export const syncInstalls = async (db: PrismaClient, ns: Namespace | null, now = new Date()): Promise<Result<{ updated: number; indexed: number }, AppError>> => {
  const changed = await installTotals(db, new Date(now.toISOString().slice(0, 10)));
  if (!changed.ok) return changed;
  const written = await fromPromise(
    db.$transaction(changed.value.map((r) => db.rule.update({ where: { id: r.id }, data: { installs: r.counted }, select: { id: true } }))),
  );
  if (!written.ok) return err(dbFailure("save install totals", written.error));
  const ids = changed.value.map((r) => r.id);
  if (!ns) return ok({ updated: ids.length, indexed: 0 });
  const pages = Array.from({ length: Math.ceil(ids.length / PAGE) }, (_, i) => ids.slice(i * PAGE, (i + 1) * PAGE));
  const indexed = [];
  for (const page of pages) {
    const listed = await listedRules(db, { where: { id: { in: page } }, take: page.length });
    if (!listed.ok) return listed;
    if (listed.value.rules.length === 0) continue;
    const upserted = await fromPromise(ns.write({ upsert_rows: listed.value.rules.map((r) => toSearchRow(r, Date.now())), schema: searchSchema }));
    if (!upserted.ok) return err(searchFailure("write install counts", upserted.error));
    indexed.push(...listed.value.rules);
  }
  return ok({ updated: ids.length, indexed: indexed.length });
};
