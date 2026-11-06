import type { PrismaClient } from "@prisma/client";
import { syncRule } from "./sync-rule";
import { searchNamespace } from "./turbopuffer";

// After a commit is indexed, copies its valid rules into search so a planted rule is findable at once.
// A failed copy never fails the plant: Postgres has the rule, and the nightly drift check and
// `pnpm search:reindex` repair the index. Returns how many rules could not be copied.
export const syncIndexed = async (db: PrismaClient, owner: string, repo: string, results: readonly { rule: string; status: string }[]) => {
  const ns = searchNamespace();
  if (!ns) return 0;
  const synced = await Promise.all(results.filter((r) => r.status === "valid").map((r) => syncRule(db, ns, { owner, repo, name: r.rule })));
  return synced.filter((s) => !s.ok).length;
};
