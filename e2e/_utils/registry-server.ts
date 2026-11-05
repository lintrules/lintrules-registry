import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { CLI_BIN, FIXTURE_REGISTRY, ROOT } from "./paths";

declare module "vitest" {
  export interface ProvidedContext {
    registryUrl: string;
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

// One real registry server for the whole run: `next start` on a free port, serving the fixture registry.
export default async function setup(project: TestProject) {
  if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) throw new Error("build the registry first: pnpm build");
  if (!existsSync(CLI_BIN)) throw new Error("build the CLI first: pnpm --filter lintrules build");
  const port = await freePort();
  const nextBin = createRequire(join(ROOT, "package.json")).resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, LINTRULES_REGISTRY_DIR: FIXTURE_REGISTRY, NODE_ENV: "production" },
    stdio: "ignore",
    windowsHide: true,
  });
  const url = `http://127.0.0.1:${port}`;
  await waitFor(url, 60_000);
  project.provide("registryUrl", url);
  return () => {
    child.kill();
  };
}
