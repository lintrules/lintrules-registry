import { runPrisma } from "./run-prisma";

// `pnpm prisma <args>`: the Prisma CLI with the database URLs from src/env.ts.
process.exitCode = runPrisma(process.argv.slice(2));
