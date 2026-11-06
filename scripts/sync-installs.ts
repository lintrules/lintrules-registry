import { db } from "../src/server/db";
import { syncInstalls } from "../src/server/installs/sync-installs";
import { searchNamespace } from "../src/server/search/turbopuffer";

// usage: pnpm installs:sync
// Runs the 15-minute install sync once by hand: InstallDay totals into Rule.installs, and the changed
// rules into TURBOPUFFER_NAMESPACE when search is configured.
const synced = await syncInstalls(db, searchNamespace());
await db.$disconnect();
if (!synced.ok) {
  console.error(`install sync failed: ${synced.error.message}`);
  process.exitCode = 1;
} else {
  console.log(`install sync: ${synced.value.updated} rules updated, ${synced.value.indexed} written to search`);
}
