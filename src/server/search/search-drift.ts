import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { dbFailure } from "../registry/db-failure";
import type { AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { searchFailure } from "./search-failure";
import type { searchNamespace } from "./turbopuffer";

type Namespace = NonNullable<ReturnType<typeof searchNamespace>>;

const countSchema = z.object({ rows: z.number() });

// The nightly check: the index should hold exactly one row per rule with a valid version.
export const searchDrift = async (db: PrismaClient, ns: Namespace): Promise<Result<{ database: number; index: number; drift: number }, AppError>> => {
  const [database, index] = await Promise.all([
    fromPromise(db.rule.count({ where: { versions: { some: { status: "valid" } } } })),
    fromPromise(ns.query({ aggregate_by: { rows: ["Count"] } })),
  ]);
  if (!database.ok) return err(dbFailure("count rules", database.error));
  // A namespace nobody has written to yet does not exist; it holds no rows.
  const missing = !index.ok && typeof index.error === "object" && index.error !== null && "status" in index.error && index.error.status === 404;
  if (!index.ok && !missing) return err(searchFailure("count rows", index.error));
  const counted = countSchema.safeParse(index.ok ? index.value.aggregations : { rows: 0 });
  if (!counted.success) return err(searchFailure("count rows", counted.error));
  return ok({ database: database.value, index: counted.data.rows, drift: counted.data.rows - database.value });
};
