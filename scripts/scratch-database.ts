import { randomBytes } from "node:crypto";
import { env } from "../src/env";
import { runPrisma } from "./run-prisma";

const withDatabase = (url: string, name: string) => {
  const next = new URL(url);
  next.pathname = `/${name}`;
  return next.toString();
};

// A database of its own for one run, on the same server as DATABASE_URL. `prisma migrate deploy`
// creates it on first use; drop() removes it, connections and all.
export const scratchDatabase = (prefix: string) => {
  const name = `${prefix}_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`;
  const server = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  return {
    name,
    url: withDatabase(server, name),
    create: () => runPrisma(["db", "execute", "--stdin", "--url", withDatabase(server, "postgres")], { input: `CREATE DATABASE "${name}"` }),
    drop: () => runPrisma(["db", "execute", "--stdin", "--url", withDatabase(server, "postgres")], { input: `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)` }),
  };
};
