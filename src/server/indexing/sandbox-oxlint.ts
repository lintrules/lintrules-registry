import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, sep } from "node:path";
import type { OxlintHost } from "@lintrules/validator";
import { Sandbox } from "@vercel/sandbox";
import { z } from "zod";
import { fromPromise } from "../result/from-promise";
import { parseJson } from "../result/parse-json";

// With JS plugins Oxlint reserves about 6 GiB of address space in one block, which a 2 GB function
// refuses. A 4 vCPU sandbox (2 GB each) is the smallest that accepts it.
const VCPUS = 4;
const HOME = "/vercel/sandbox";
const TEMPLATE = `${HOME}/oxlint`;

const filesUnder = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name));
const packageRoot = (file: string): string => (existsSync(join(dirname(file), "package.json")) ? dirname(file) : packageRoot(dirname(file)));
const manifestSchema = z.object({ version: z.string().default("latest"), dependencies: z.record(z.string(), z.string()).default({}) });
const readManifest = (file: string) => {
  const parsed = parseJson(readFileSync(file, "utf8"));
  const manifest = manifestSchema.safeParse(parsed.ok ? parsed.value : null);
  return manifest.success ? manifest.data : manifestSchema.parse({});
};
const installedVersion = (from: string, name: string): string => {
  const manifest = join(from, "node_modules", name, "package.json");
  if (existsSync(manifest)) return readManifest(manifest).version;
  return dirname(from) === from ? "latest" : installedVersion(dirname(from), name);
};

// The template holds Oxlint and the plugin at exactly the versions this deploy ships, so its name
// is a hash of them: a deploy that changes either builds a new template on its first plant.
const describeTemplate = () => {
  const validator = createRequire(join(process.cwd(), "package.json")).resolve("@lintrules/validator");
  const fromValidator = createRequire(validator);
  const pluginEntry = fromValidator.resolve("@lintrules/eslint-plugin");
  const plugin = packageRoot(pluginEntry);
  const dependencies = {
    oxlint: readManifest(fromValidator.resolve("oxlint/package.json")).version,
    ...Object.fromEntries(Object.keys(readManifest(join(plugin, "package.json")).dependencies).map((name) => [name, installedVersion(plugin, name)])),
  };
  const pluginFiles = filesUnder(plugin)
    .filter((f) => !relative(plugin, f).split(sep).includes("node_modules"))
    .map((f) => ({ path: relative(plugin, f).split(sep).join("/"), content: readFileSync(f) }));
  const hash = createHash("sha256").update(JSON.stringify(dependencies));
  for (const f of pluginFiles) hash.update(f.path).update(f.content);
  return {
    name: `lintrules-oxlint-${hash.digest("hex").slice(0, 16)}`,
    dependencies,
    pluginFiles,
    pluginEntry: `${TEMPLATE}/node_modules/@lintrules/eslint-plugin/${relative(plugin, pluginEntry).split(sep).join("/")}`,
  };
};

const startFork = async (template: ReturnType<typeof describeTemplate>) => {
  return fromPromise(
    Sandbox.getOrCreate({
      name: template.name,
      runtime: "node22",
      resources: { vcpus: VCPUS },
      persistent: true,
      timeout: 10 * 60_000,
      onCreate: async (s) => {
        await s.writeFiles([{ path: "oxlint/package.json", content: Buffer.from(JSON.stringify({ private: true, dependencies: template.dependencies })) }]);
        const install = await s.runCommand({ cmd: "npm", args: ["install", "--omit=dev", "--no-audit", "--no-fund"], cwd: TEMPLATE });
        // A template without Oxlint must not outlive this attempt; the next plant builds it again.
        if (install.exitCode !== 0) return void (await s.delete());
        await s.writeFiles(template.pluginFiles.map((f) => ({ path: `oxlint/node_modules/@lintrules/eslint-plugin/${f.path}`, content: f.content })));
      },
    }).then(async (s) => {
      // Stopping snapshots the template, and a fork starts from that snapshot.
      await s.stop();
      // Rule code is untrusted, so the fork that runs it has no network.
      return Sandbox.fork({ sourceSandbox: template.name, persistent: false, resources: { vcpus: VCPUS }, timeout: 3 * 60_000, networkPolicy: "deny-all" });
    }),
  );
};

// One fork per indexing run, started on first use. `failure` says the sandbox itself failed, so the
// caller retries later instead of rejecting the rule.
export const openSandboxOxlint = () => {
  const template = describeTemplate();
  const state: { fork?: ReturnType<typeof startFork>; runs: number; failure?: string } = { runs: 0 };
  const failed = (what: string, cause: unknown) => {
    state.failure = `Vercel Sandbox could not ${what}: ${cause instanceof Error ? cause.message : String(cause)}`;
    return { stdout: "", stderr: state.failure };
  };
  const host: OxlintHost = {
    pluginEntry: template.pluginEntry,
    run: async (stage, args) => {
      state.fork ??= startFork(template);
      const fork = await state.fork;
      if (!fork.ok) return failed("start Oxlint", fork.error);
      state.runs += 1;
      const dir = `runs/${state.runs}`;
      const local = filesUnder(stage);
      const uploaded = await fromPromise(
        fork.value.writeFiles(local.map((f) => ({ path: `${dir}/${relative(stage, f).split(sep).join("/")}`, content: readFileSync(f) }))),
      );
      if (!uploaded.ok) return failed("receive the rule", uploaded.error);
      const ran = await fromPromise(
        fork.value
          .runCommand({ cmd: "node", args: [`${TEMPLATE}/node_modules/oxlint/bin/oxlint`, ...args], cwd: `${HOME}/${dir}`, env: { LINTRULES_DIR: `${HOME}/${dir}/rules`, LINTRULES_CACHE: "0" } })
          .then(async (c) => ({ stdout: await c.stdout(), stderr: await c.stderr() })),
      );
      if (!ran.ok) return failed("run Oxlint", ran.error);
      const fixtures = local.filter((f) => relative(stage, f).split(sep)[0] === "fixtures");
      const fixing = args.some((a) => a.startsWith("--fix"));
      for (const f of fixing ? fixtures : []) {
        const fixed = await fromPromise(fork.value.readFileToBuffer({ path: `${HOME}/${dir}/${relative(stage, f).split(sep).join("/")}` }));
        if (!fixed.ok) return failed("return a fixed fixture", fixed.error);
        if (fixed.value) writeFileSync(f, fixed.value);
      }
      return ran.value;
    },
  };
  return {
    host,
    failure: () => state.failure,
    close: async () => {
      const fork = state.fork ? await state.fork : null;
      if (!fork?.ok) return true;
      // A fork that will not stop still ends at its timeout, so this only reports it.
      const stopped = await fromPromise(fork.value.stop());
      return stopped.ok;
    },
  };
};
