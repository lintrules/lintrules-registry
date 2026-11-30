import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { runPrisma } from "../../scripts/run-prisma";
import { scratchDatabase } from "../../scripts/scratch-database";
import { missingNamespace } from "../../src/server/search/missing-namespace";
import { testNamespace } from "../../src/server/search/test-namespace";
import { fixtureRule, pushRepo } from "./fixture-repos";
import { startGitFixtureServer } from "./git-fixture-server";
import { CLI_BIN, ROOT } from "./paths";

declare module "vitest" {
  export interface ProvidedContext {
    registryUrl: string;
    // A second registry that reads real GitHub as the lintrules app, or "" when the app is not configured.
    githubRegistryUrl: string;
    // The Turbopuffer namespace the registry searches, or "" when search answers from Postgres.
    searchNamespace: string;
  }
}

const GITHUB_APP = ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_APP_INSTALLATION_ID"] as const;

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

const startNext = async (env: NodeJS.ProcessEnv) => {
  const port = await freePort();
  const nextBin = createRequire(join(ROOT, "package.json")).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: ROOT, env, stdio: "ignore", windowsHide: true });
  return { url: `http://127.0.0.1:${port}`, child };
};

// One real registry for the whole run: `next start` on a free port, with a database and a blob
// folder of the run's own, reading GitHub from a local git fixture server. Nothing is seeded: the
// first test to add a rule plants it, as a user would.
export default async function setup(project: TestProject) {
  if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) throw new Error("build the registry first: pnpm build");
  if (!existsSync(CLI_BIN)) throw new Error("build the CLI first: pnpm --filter @lintrules/cli build");
  const database = scratchDatabase("lintrules_e2e");
  const blobDir = mkdtempSync(join(tmpdir(), "lintrules-e2e-blobs-"));
  const repoRoot = mkdtempSync(join(tmpdir(), "lintrules-e2e-repos-"));
  const fixture = await startGitFixtureServer(repoRoot);
  const children: ChildProcess[] = [];
  // Search gets a rules-test-<run id> namespace: the one `pnpm verify` made, or one of this run's own
  // that is dropped at the end. Planting a rule syncs it there. Without Turbopuffer, or when it does
  // not answer, search uses Postgres.
  const given = process.env.TURBOPUFFER_NAMESPACE;
  const own = given?.startsWith("rules-test-") ? null : testNamespace();
  const search = own ?? testNamespace(given);
  const reachable = search.ok ? await search.value.ns.metadata().then(() => true, (e: unknown) => missingNamespace(e)) : false;
  const namespace = search.ok && reachable ? search.value.name : undefined;
  if (!namespace) console.warn(`search e2e runs on the Postgres fallback: ${search.ok ? `Turbopuffer did not answer for ${search.value.name}` : "TURBOPUFFER_API_KEY or TURBOPUFFER_REGION is not set"}`);
  const stop = async () => {
    if (own?.ok) await own.value.drop();
    for (const child of children) {
      const exited = child.exitCode === null ? new Promise((resolveExit) => child.once("exit", resolveExit)) : null;
      child.kill();
      await exited;
    }
    await fixture.close();
    database.drop();
    rmSync(blobDir, { recursive: true, force: true });
    rmSync(repoRoot, { recursive: true, force: true });
  };
  if (runPrisma(["migrate", "deploy"], { databaseUrl: database.url }) !== 0) {
    await stop();
    throw new Error(`could not migrate ${database.name}: is Postgres up? (pnpm db:up)`);
  }
  await pushRepo(fixture.url, "lintrules", "lintrules", { files: [...fixtureRule("no-em-dash", "1.1.0"), ...fixtureRule("prefer-stub-env", "1.1.0")] });

  const base = { ...process.env, DATABASE_URL: database.url, DATABASE_URL_UNPOOLED: database.url, LINTRULES_BLOB_DIR: blobDir, NODE_ENV: "production" as const };
  const withoutApp = Object.fromEntries(Object.entries(base).filter(([k]) => !(GITHUB_APP as readonly string[]).includes(k)));
  // spawn leaves out a variable whose value is undefined.
  const local = await startNext({ ...withoutApp, NODE_ENV: "production", GITHUB_API_URL: fixture.url, TURBOPUFFER_NAMESPACE: namespace });
  children.push(local.child);
  const appReady = GITHUB_APP.every((k) => process.env[k]);
  const real = appReady ? await startNext({ ...base, GITHUB_API_URL: "https://api.github.com" }) : null;
  if (real) children.push(real.child);
  try {
    await Promise.all([waitFor(local.url, 60_000), ...(real ? [waitFor(real.url, 60_000)] : [])]);
  } catch (e) {
    await stop();
    throw e;
  }
  project.provide("registryUrl", local.url);
  project.provide("githubApiUrl", fixture.url);
  project.provide("githubRegistryUrl", real?.url ?? "");
  project.provide("searchNamespace", namespace ?? "");
  return stop;
}
