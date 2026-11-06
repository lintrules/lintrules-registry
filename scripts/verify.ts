import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createConnection } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { testNamespace } from "../src/server/search/test-namespace";
import { scratchDatabase } from "./scratch-database";

// `pnpm verify`: the whole stack, in order, stopping at the first failure. It ends with a summary
// meant to be pasted into a PR body.
const ROOT = join(import.meta.dirname, "..");
const started = Date.now();
const database = scratchDatabase("lintrules_verify");
const blobDir = mkdtempSync(join(tmpdir(), "lintrules-verify-blobs-"));
// Search gets a namespace of this run's own, rules-test-<run id>, never rules-staging or rules-prod.
const search = testNamespace();
const stackEnv = {
  ...process.env,
  TURBOPUFFER_NAMESPACE: undefined,
  DATABASE_URL: database.url,
  DATABASE_URL_UNPOOLED: database.url,
  LINTRULES_BLOB_DIR: blobDir,
  ...(search.ok ? { TURBOPUFFER_NAMESPACE: search.value.name } : {}),
};
const searchNote = search.ok ? `Turbopuffer namespace ${search.value.name}` : `no Turbopuffer (${search.error}): search ran on the Postgres fallback`;

// Pass, fail or Ctrl-C, the run's database, blobs and namespace go.
const cleanUp = async () => {
  database.drop();
  rmSync(blobDir, { recursive: true, force: true });
  if (search.ok) console.log(`${(await search.value.drop()) ? "deleted" : "COULD NOT DELETE"} ${search.value.name}`);
};
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => {
    void cleanUp().then(() => process.exit(130));
  });

type Step = { name: string; ok: boolean; ms: number; detail: string };
const steps: Step[] = [];

const run = (command: string, args: readonly string[], extraEnv: Record<string, string> = {}) =>
  new Promise<{ code: number; output: string }>((resolveRun) => {
    const child = spawn(command, args, { cwd: ROOT, env: { ...stackEnv, ...extraEnv }, shell: process.platform === "win32" });
    const chunks: string[] = [];
    const tee = (to: NodeJS.WriteStream) => (chunk: Buffer) => {
      chunks.push(chunk.toString());
      to.write(chunk);
    };
    child.stdout.on("data", tee(process.stdout));
    child.stderr.on("data", tee(process.stderr));
    child.on("close", (code) => resolveRun({ code: code ?? 1, output: chunks.join("") }));
  });

const plain = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, "");
const vitestCount = (output: string) => /Tests\s+(\d+ passed[^\n]*)/.exec(plain(output))?.[1]?.trim().replaceAll(" | ", ", ") ?? "no count";
const playwrightCount = (output: string) => /(\d+ passed)/.exec(plain(output))?.[1] ?? "no count";

const step = async (name: string, body: () => Promise<{ ok: boolean; detail: string }>) => {
  console.log(`\n=== verify: ${name}`);
  const at = Date.now();
  const outcome = await body();
  steps.push({ name, ok: outcome.ok, ms: Date.now() - at, detail: outcome.detail });
  return outcome.ok;
};

const pnpm = async (args: readonly string[], detail: (output: string) => string = () => "", extraEnv: Record<string, string> = {}) => {
  const { code, output } = await run("pnpm", args, extraEnv);
  return { ok: code === 0, detail: code === 0 ? detail(output) : `exit ${code}` };
};

const reachable = (url: string) =>
  new Promise<boolean>((resolveReach) => {
    const { hostname, port } = new URL(url);
    const socket = createConnection({ host: hostname, port: Number(port || 5432) });
    const settle = (up: boolean) => {
      socket.destroy();
      resolveReach(up);
    };
    socket.setTimeout(2000);
    socket.once("connect", () => settle(true));
    socket.once("timeout", () => settle(false));
    socket.once("error", () => settle(false));
  });

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

const summary = (passed: boolean) =>
  [
    `pnpm verify ${passed ? "passed" : "FAILED"} in ${seconds(Date.now() - started)} (${process.platform} ${process.arch}, node ${process.version})`,
    "",
    `Search: ${searchNote}.`,
    "",
    "| Step | Result | Time | Detail |",
    "| --- | --- | --- | --- |",
    ...steps.map((s) => `| ${s.name} | ${s.ok ? "ok" : "FAILED"} | ${seconds(s.ms)} | ${s.detail} |`),
  ].join("\n");

const pipeline: readonly [string, () => Promise<{ ok: boolean; detail: string }>][] = [
  [
    "Postgres",
    async () => {
      if (await reachable(database.url)) return { ok: true, detail: "already running" };
      const { code } = await run("docker", ["compose", "up", "-d", "--wait", "db"]);
      return { ok: code === 0, detail: code === 0 ? "started with docker compose" : `docker compose exit ${code}` };
    },
  ],
  [
    "Migrate a fresh database",
    async () => {
      const migrated = await pnpm(["exec", "prisma", "migrate", "deploy"]);
      if (!migrated.ok) return migrated;
      const drift = await pnpm(["db:migrate:check"]);
      return { ok: drift.ok, detail: drift.ok ? `${database.name}, no schema drift` : `schema drift: ${drift.detail}` };
    },
  ],
  [
    "GitHub App",
    () => pnpm(["github:check"], (output) => /installation token: (.*)|(GITHUB_APP_\* not set)/.exec(plain(output))?.slice(1).find(Boolean) ?? ""),
  ],
  ["Lint", () => pnpm(["lint"], () => "0 problems")],
  ["Typecheck", () => pnpm(["typecheck"], () => "registry and CLI")],
  [
    "Contract",
    async () => {
      const generated = await pnpm(["contract:generate"]);
      if (!generated.ok) return generated;
      const { code } = await run("git", ["diff", "--exit-code", "--stat", "--", "packages/cli/contract", "packages/cli/src/_generated"]);
      return { ok: code === 0, detail: code === 0 ? "regenerated, unchanged" : "regenerating changed the committed contract" };
    },
  ],
  [
    "Unit tests",
    async () => {
      const registry = await pnpm(["test"], vitestCount, { RUN_DB: "1", RUN_SEARCH: "1" });
      if (!registry.ok) return registry;
      const cli = await pnpm(["--filter", "lintrules", "test"], vitestCount);
      return { ok: cli.ok, detail: `registry with RUN_DB=1 RUN_SEARCH=1: ${registry.detail}; CLI: ${cli.detail}` };
    },
  ],
  [
    "Build",
    async () => {
      const web = await pnpm(["build"]);
      if (!web.ok) return web;
      return pnpm(["--filter", "lintrules", "build"], () => "next build and the CLI");
    },
  ],
  ["Lint rule fixtures", () => pnpm(["lint-rules:test"], (output) => /ok: (\d+ of \d+ rules pass)/.exec(plain(output))?.[1] ?? "")],
  ["CLI e2e", () => pnpm(["test:e2e"], vitestCount)],
  ["Web e2e", () => pnpm(["test:web"], playwrightCount)],
];

const passed = await pipeline.reduce(async (prev, [name, body]) => (await prev) && step(name, body), Promise.resolve(true));
await cleanUp();
console.log(`\n${summary(passed)}`);
process.exitCode = passed ? 0 : 1;
