import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, inject } from "vitest";
import type { E2eHeader } from "./header";
import { CLI_BIN, FIXTURE_REGISTRY } from "./paths";

const WINDOWS_SYSTEM_ENV = ["SystemRoot", "windir", "ComSpec", "PATHEXT", "TEMP", "TMP", "SystemDrive", "ProgramData"];
const currentOs = process.platform === "win32" ? "windows" : "linux";

// The child's environment is built from scratch, so nothing from the machine running the tests
// (a real HOME, a real registry URL, colour settings) leaks into what is being tested.
const envFor = (home: string, extra: Readonly<Record<string, string>>) => ({
  ...(process.platform === "win32" ? Object.fromEntries(WINDOWS_SYSTEM_ENV.flatMap((k) => (process.env[k] ? [[k, process.env[k]!]] : []))) : {}),
  PATH: process.env.PATH ?? "",
  HOME: home,
  USERPROFILE: home,
  APPDATA: join(home, "AppData", "Roaming"),
  LOCALAPPDATA: join(home, "AppData", "Local"),
  LANG: "C.UTF-8",
  NO_COLOR: "1",
  NODE_ENV: "production" as const,
  LINTRULES_REGISTRY_URL: inject("registryUrl"),
  ...extra,
});

const setUp = () => {
  const home = realpathSync.native(mkdtempSync(join(tmpdir(), "lintrules-e2e-")));
  const project = join(home, "project with spaces");
  mkdirSync(project);
  writeFileSync(join(project, "package.json"), JSON.stringify({ name: "e2e-project", private: true }));
  return {
    home,
    project,
    lintrules: (args: readonly string[], opts: { input?: string; env?: Readonly<Record<string, string>> } = {}) => {
      const r = spawnSync(process.execPath, [CLI_BIN, ...args], {
        cwd: project,
        env: envFor(home, opts.env ?? {}),
        input: opts.input ?? "",
        encoding: "utf8",
        timeout: 120_000,
        windowsHide: true,
      });
      return { code: r.status, stdout: r.stdout, stderr: r.stderr };
    },
    path: (...parts: string[]) => join(project, ...parts),
    read: (...parts: string[]) => readFileSync(join(project, ...parts), "utf8"),
    exists: (...parts: string[]) => existsSync(join(project, ...parts)),
    write: (rel: string, content: string) => {
      mkdirSync(dirname(join(project, rel)), { recursive: true });
      writeFileSync(join(project, rel), content);
    },
    copyFixtureRule: (owner: string, name: string, version: string, to: string) =>
      cpSync(join(FIXTURE_REGISTRY, owner, name, version), join(project, to), { recursive: true }),
  };
};

type Ctx = ReturnType<typeof setUp>;

export const cliScenario = (header: E2eHeader, name: string, body: (ctx: () => Ctx) => void) =>
  describe.runIf(header.os.includes(currentOs))(`${name} (cli)`, () => {
    const state: { ctx: Ctx | null } = { ctx: null };
    beforeEach(() => {
      state.ctx = setUp();
    });
    afterEach(() => {
      // Windows can hold a just-closed file for a moment; a leftover temp dir is not a failure.
      if (state.ctx) rmSync(state.ctx.home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    });
    body(() => {
      if (!state.ctx) throw new Error("scenario setup failed");
      return state.ctx;
    });
  });
