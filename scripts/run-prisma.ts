import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { env } from "../src/env";

const ROOT = join(import.meta.dirname, "..");
const prismaBin = createRequire(join(ROOT, "package.json")).resolve("prisma/build/index.js");

// Runs the Prisma CLI against a database, the env.ts default unless one is given. Migrations use the
// unpooled URL when there is one, since Neon's pooler cannot hold the advisory lock migrate takes.
export const runPrisma = (args: readonly string[], opts: { databaseUrl?: string; input?: string } = {}) => {
  const url = opts.databaseUrl ?? env.DATABASE_URL;
  const unpooled = opts.databaseUrl ?? env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  return (
    spawnSync(process.execPath, [prismaBin, ...args], {
      cwd: ROOT,
      stdio: [opts.input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
      ...(opts.input === undefined ? {} : { input: opts.input }),
      env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: unpooled, PRISMA_HIDE_UPDATE_MESSAGE: "1" },
    }).status ?? 1
  );
};
