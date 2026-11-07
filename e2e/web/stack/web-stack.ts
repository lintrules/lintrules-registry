import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runPrisma } from "../../../scripts/run-prisma";
import { scratchDatabase } from "../../../scripts/scratch-database";
import { missingNamespace } from "../../../src/server/search/missing-namespace";
import { testNamespace } from "../../../src/server/search/test-namespace";
import { fixtureRule, pushRepo } from "../../_utils/fixture-repos";
import { startGitFixtureServer } from "../../_utils/git-fixture-server";
import { ROOT } from "../../_utils/paths";
import { GARDEN } from "./garden";
import { WEB_PORT } from "./web-port";

const GITHUB_APP = ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_APP_INSTALLATION_ID"];

const call = async (base: string, procedure: string, input: unknown) => {
  const res = await fetch(`${base}/api/cli/trpc/${procedure}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ json: input }) });
  if (!res.ok) throw new Error(`${procedure} failed: ${res.status} ${await res.text()}`);
  return res.json();
};

const waitFor = async (url: string, ms: number) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (await fetch(url).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`the registry did not start at ${url} within ${ms} ms`);
};

// One `next start` for the web suite, with a database, blob folder and search namespace of its own.
export default async function setup() {
  if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) throw new Error("build the registry first: pnpm build");
  const database = scratchDatabase("lintrules_web");
  const blobDir = mkdtempSync(join(tmpdir(), "lintrules-web-blobs-"));
  const repoRoot = mkdtempSync(join(tmpdir(), "lintrules-web-repos-"));
  const fixture = await startGitFixtureServer(repoRoot);
  const search = testNamespace();
  const reachable = search.ok ? await search.value.ns.metadata().then(() => true, (e: unknown) => missingNamespace(e)) : false;
  if (!reachable) console.warn("web e2e searches on the Postgres fallback: Turbopuffer is not configured or did not answer");
  const children: ChildProcess[] = [];
  const stop = async () => {
    for (const child of children) {
      const exited = child.exitCode === null ? new Promise((r) => child.once("exit", r)) : null;
      child.kill();
      await exited;
    }
    if (search.ok) await search.value.drop();
    await fixture.close();
    database.drop();
    rmSync(blobDir, { recursive: true, force: true });
    rmSync(repoRoot, { recursive: true, force: true });
  };
  if (runPrisma(["migrate", "deploy"], { databaseUrl: database.url }) !== 0) {
    await stop();
    throw new Error(`could not migrate ${database.name}: is Postgres up? (pnpm db:up)`);
  }
  const cronSecret = randomBytes(16).toString("hex");
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !GITHUB_APP.includes(k) && k !== "TURBOPUFFER_NAMESPACE"));
  const env = {
    ...base,
    NODE_ENV: "production" as const,
    DATABASE_URL: database.url,
    DATABASE_URL_UNPOOLED: database.url,
    LINTRULES_BLOB_DIR: blobDir,
    GITHUB_API_URL: fixture.url,
    CRON_SECRET: cronSecret,
    ...(search.ok && reachable ? { TURBOPUFFER_NAMESPACE: search.value.name } : {}),
  };
  const nextBin = createRequire(join(ROOT, "package.json")).resolve("next/dist/bin/next");
  const url = `http://localhost:${WEB_PORT}`;
  children.push(spawn(process.execPath, [nextBin, "start", "-p", String(WEB_PORT)], { cwd: ROOT, env, stdio: process.env.WEB_E2E_SERVER_LOG ? "inherit" : "ignore", windowsHide: true }));
  try {
    await waitFor(`${url}/api/trpc/totals`, 60_000);
    for (const g of [GARDEN.verified, GARDEN.unverified]) {
      const sha = await pushRepo(fixture.url, g.owner, g.repo, { files: g.rules.flatMap((r) => fixtureRule(r, "1.1.0")) });
      await call(url, "indexRule", { owner: g.owner, repo: g.repo, sha });
    }
    for (const [id, projects] of Object.entries(GARDEN.plants)) {
      const [owner, repo, rule] = id.split("/");
      for (const n of Array.from({ length: projects }, (_, i) => i)) {
        const project = createHash("sha256").update(`web-e2e-project-${n}`).digest("hex");
        await call(url, "resolveRule", { owner, repo, rule, plant: { project } });
      }
    }
    const synced = await fetch(`${url}/api/cron/install-sync`, { headers: { authorization: `Bearer ${cronSecret}` } });
    if (!synced.ok) throw new Error(`install sync failed: ${synced.status} ${await synced.text()}`);
  } catch (e) {
    await stop();
    throw e;
  }
  return stop;
}
