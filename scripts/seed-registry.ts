import { resolve } from "node:path";
import { db } from "../src/server/db";
import { seedRegistry } from "../src/server/registry/seed-registry";

// Seeds every <owner>/<name>/<version>/ folder under the given root (the e2e fixtures by default) as valid.
const root = resolve(process.argv[2] ?? "e2e/fixtures/registry");
const seeded = await seedRegistry(db, root);
await db.$disconnect();
if (seeded.ok) {
  const { inserted, versions, rules } = seeded.value;
  const kept = versions - inserted;
  console.log(`seeded ${inserted} versions across ${rules} rules${kept ? ` (${kept} already there)` : ""}`);
} else {
  console.error(`seed failed: ${seeded.error.message}`, seeded.error.cause ?? "");
  process.exitCode = 1;
}
