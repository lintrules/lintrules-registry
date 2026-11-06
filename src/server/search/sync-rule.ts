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

// Copies one rule from Postgres into the index: an upsert by rule id when it has a valid version, a
// delete when it has none. Running it twice writes the same row.
export const syncRule = async (db: PrismaClient, ns: Namespace, rule: { owner: string; repo: string; name: string }): Promise<Result<{ listed: boolean }, AppError>> => {
  const found = await listedRules(db, { where: { name: rule.name, repo: rule.repo, publisher: { login: rule.owner } }, take: 1 });
  if (!found.ok) return found;
  const listed = found.value.rules[0];
  const written = await fromPromise(
    listed
      ? ns.write({ upsert_rows: [toSearchRow(listed, Date.now())], schema: searchSchema })
      : ns.write({ delete_by_filter: ["ref", "Eq", `${rule.owner}/${rule.repo}/${rule.name}`] }),
  );
  // Deleting from a namespace that was never written has nothing to delete.
  return written.ok || (!listed && missingNamespace(written.error))
    ? ok({ listed: Boolean(listed) })
    : err(searchFailure(`sync ${rule.owner}/${rule.repo}/${rule.name}`, written.error));
};
