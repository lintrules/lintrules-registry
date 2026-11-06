import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { runPrisma } from "../../scripts/run-prisma";
import { scratchDatabase } from "../../scripts/scratch-database";
import { testNamespace } from "../../src/server/search/test-namespace";
import { CLI_BIN, FIXTURE_REGISTRY, ROOT } from "./paths";

declare module "vitest" {
  export interface ProvidedContext {
    registryUrl: string;
    // The Turbopuffer namespace the registry searches, or "" when search answers from Postgres.
    searchNamespace: string;
  }
}

const freePort = () =>
  new Promise<number>((resolvePort, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => (typeof address === "object" && address ? resolvePort(address.port) : reject(new Error("no port"))));
    });
  });

const waitFor = async (url: string, ms: number) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const up = await fetch(url).then((r) => r.ok, () => false);
    if (up) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`the registry did not start at ${url} within ${ms} ms`);
};

// One real registry server for the whole run: `next start` on a free port, backed by a database and
// a blob folder of the run's own, migrated and seeded with the fixture registry.
export default async function setup(project: TestProject) {
  if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) throw new Error("build the registry first: pnpm build");
  if (!existsSync(CLI_BIN)) throw new Error("build the CLI first: pnpm --filter lintrules build");
  const database = scratchDatabase("lintrules_e2e");
  const blobDir = mkdtempSync(join(tmpdir(), "lintrules-e2e-blobs-"));
  const env = { ...process.env, DATABASE_URL: database.url, DATABASE_URL_UNPOOLED: database.url, LINTRULES_BLOB_DIR: blobDir, NODE_ENV: "production" as const };
  const cleanUp = () => {
    database.drop();
    rmSync(blobDir, { recursive: true, force: true });
  };
  if (runPrisma(["migrate", "deploy"], { databaseUrl: database.url }) !== 0) {
    cleanUp();
    throw new Error(`could not migrate ${database.name}: is Postgres up? (pnpm db:up)`);
  }
  const tsx = createRequire(join(ROOT, "package.json")).resolve("tsx/cli");
  const seeded = spawnSync(process.execPath, [tsx, "scripts/seed-registry.ts", FIXTURE_REGISTRY], { cwd: ROOT, env, stdio: "inherit", windowsHide: true });
  if (seeded.status !== 0) {
    cleanUp();
    throw new Error(`could not seed ${database.name}`);
  }
  // Search gets a rules-test-<run id> namespace: the one `pnpm verify` made, or one of this run's own
  // that is dropped at the end. Without Turbopuffer, or when it cannot be reached, search uses Postgres.
  const given = process.env.TURBOPUFFER_NAMESPACE;
  const own = given?.startsWith("rules-test-") ? null : testNamespace();
  const namespace = own ? (own.ok ? own.value.name : undefined) : given;
  const indexed =
    namespace !== undefined &&
    spawnSync(process.execPath, [tsx, "scripts/reindex-search.ts"], { cwd: ROOT, env: { ...env, TURBOPUFFER_NAMESPACE: namespace }, stdio: "inherit", windowsHide: true })
      .status === 0;
  if (!indexed) console.warn(`search e2e runs on the Postgres fallback: ${namespace ? `could not index ${namespace}` : "TURBOPUFFER_API_KEY or TURBOPUFFER_REGION is not set"}`);
  const port = await freePort();
  const nextBin = createRequire(join(ROOT, "package.json")).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: ROOT,
    // spawn leaves out a variable whose value is undefined.
    env: { ...env, TURBOPUFFER_NAMESPACE: indexed ? namespace : undefined },
    stdio: "ignore",
    windowsHide: true,
  });
  const stop = async () => {
    const exited = child.exitCode === null ? new Promise((resolveExit) => child.once("exit", resolveExit)) : null;
    child.kill();
    await exited;
    cleanUp();
    if (own?.ok) await own.value.drop();
  };
  const url = `http://127.0.0.1:${port}`;
  try {
    await waitFor(url, 60_000);
  } catch (e) {
    await stop();
    throw e;
  }
  project.provide("registryUrl", url);
  project.provide("searchNamespace", indexed && namespace ? namespace : "");
  return stop;
}
