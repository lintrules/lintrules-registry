import type { PrismaClient } from "@prisma/client";
import type { AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { listedRules } from "./listed-rules";
import { missingNamespace } from "./missing-namespace";
import { searchFailure } from "./search-failure";
import { searchSchema } from "./search-schema";
import type { searchNamespace } from "./turbopuffer";
import { toSearchRow } from "./to-search-row";

type Namespace = NonNullable<ReturnType<typeof searchNamespace>>;

const PAGE = 1000;

const writePages = async (db: PrismaClient, ns: Namespace, startedAt: number, after: string | undefined, upserted: number): Promise<Result<number, AppError>> => {
  const page = await listedRules(db, { take: PAGE, ...(after ? { after } : {}) });
  if (!page.ok) return page;
  if (page.value.rules.length > 0) {
    const written = await fromPromise(ns.write({ upsert_rows: page.value.rules.map((r) => toSearchRow(r, startedAt)), schema: searchSchema }));
    if (!written.ok) return err(searchFailure("write a page of rules", written.error));
  }
  const total = upserted + page.value.rules.length;
  return page.value.last ? writePages(db, ns, startedAt, page.value.last, total) : ok(total);
};

// Rebuilds the namespace from Postgres: upserts every listed rule, then deletes every row this run
// did not write. A rule synced while this runs carries a later synced_at, so it survives.
export const reindexSearch = async (db: PrismaClient, ns: Namespace): Promise<Result<{ upserted: number; deleted: number }, AppError>> => {
  const startedAt = Date.now();
  const upserted = await writePages(db, ns, startedAt, undefined, 0);
  if (!upserted.ok) return upserted;
  const swept = await fromPromise(ns.write({ delete_by_filter: ["synced_at", "Lt", startedAt] }));
  if (!swept.ok && !missingNamespace(swept.error)) return err(searchFailure("delete stale rows", swept.error));
  return ok({ upserted: upserted.value, deleted: swept.ok ? (swept.value.rows_deleted ?? 0) : 0 });
};
