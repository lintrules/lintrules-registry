import { runPrisma } from "./run-prisma";
import { scratchDatabase } from "./scratch-database";

// Fails when prisma/schema.prisma describes a database the migrations do not build. Prisma replays
// the migrations into an empty scratch database and diffs the result against the schema.
const shadow = scratchDatabase("lintrules_shadow");
const created = shadow.create();
const status =
  created === 0
    ? runPrisma([
        "migrate",
        "diff",
        "--from-migrations",
        "prisma/migrations",
        "--to-schema-datamodel",
        "prisma/schema.prisma",
        "--shadow-database-url",
        shadow.url,
        "--exit-code",
      ])
    : created;
shadow.drop();
console.log(status === 0 ? "schema.prisma and prisma/migrations agree" : `schema.prisma and prisma/migrations drifted (exit ${status}): run prisma migrate dev`);
process.exitCode = status;
