import { env } from "../src/env";
import { db } from "../src/server/db";
import { reindexSearch } from "../src/server/search/reindex-search";
import { searchDrift } from "../src/server/search/search-drift";
import { searchNamespace } from "../src/server/search/turbopuffer";

// usage: pnpm search:reindex [--check]
// Rebuilds TURBOPUFFER_NAMESPACE from Postgres, the source of truth. --check only compares row
// counts, as the nightly cron does, and exits 1 on drift.
const check = process.argv.includes("--check");
const ns = searchNamespace();
if (!ns) {
  console.error("search is not configured: set TURBOPUFFER_API_KEY, TURBOPUFFER_REGION and TURBOPUFFER_NAMESPACE");
  process.exit(1);
}
const started = Date.now();
const outcome = check ? await searchDrift(db, ns) : await reindexSearch(db, ns);
await db.$disconnect();
if (!outcome.ok) {
  console.error(`${check ? "drift check" : "reindex"} of ${env.TURBOPUFFER_NAMESPACE} failed: ${outcome.error.message}`, outcome.error.cause ?? "");
  process.exit(1);
}
const took = `${((Date.now() - started) / 1000).toFixed(1)}s`;
if ("drift" in outcome.value) {
  const { database, index, drift } = outcome.value;
  console.log(`${env.TURBOPUFFER_NAMESPACE}: ${index} rows, Postgres lists ${database} rules, drift ${drift} (${took})`);
  process.exitCode = drift === 0 ? 0 : 1;
} else {
  console.log(`${env.TURBOPUFFER_NAMESPACE}: upserted ${outcome.value.upserted} rules, deleted ${outcome.value.deleted} stale rows (${took})`);
}
