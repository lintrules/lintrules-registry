import { relative, resolve, sep } from "node:path";
import { callRegistry } from "../../clients/registry-api/registry-api.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { parseJson } from "../../core/json/parse-json.js";
import { out } from "../../core/terminal/out.js";
import { parseRuleRef } from "./rule-ref.js";
import { ruleFolder } from "./rule-files.js";
import { ruleManifestSchema } from "./rule-manifest.js";

const fromRegistry = async (owner: string, name: string, version: string | undefined) => {
  const found = await out.task(`resolving ${owner}/${name}`, () => callRegistry("resolveRule", { owner, name, ...(version ? { version } : {}) }));
  if (!found.ok) return found;
  const { files: ruleFiles, hash, manifest } = found.value;
  if (ruleFolder.hash(ruleFiles) !== hash)
    return err(cliErr("Integrity", { code: "rule.hash_mismatch", what: `${owner}/${name}@${found.value.version} does not match its published hash`, remedy: "retry; if it happens again, do not install this rule and report it" }));
  return ok({ id: manifest.id, version: found.value.version, source: `${owner}/${name}`, hash, files: ruleFiles, manifest: { ...manifest, version: found.value.version } });
};

const fromPath = async (cwd: string, path: string) => {
  const dir = resolve(cwd, path);
  const read = await ruleFolder.read(dir);
  if (!read.ok) return read;
  const manifestFile = read.value.find((f) => f.path === "lintrule.json");
  const json = manifestFile ? parseJson(manifestFile.content) : null;
  const manifest = json?.ok ? ruleManifestSchema.safeParse(json.value) : null;
  if (!manifest?.success)
    return err(cliErr("Usage", { code: "rule.no_manifest", what: `${path} is not a rule folder`, path: dir, remedy: "point at a folder with a valid lintrule.json, or run `lintrules test` on it" }));
  const source = relative(cwd, dir).split(sep).join("/") || ".";
  return ok({ id: manifest.data.id, version: manifest.data.version, source: source.startsWith(".") ? source : `./${source}`, hash: ruleFolder.hash(read.value), files: read.value, manifest: manifest.data });
};

type Resolved = Extract<Awaited<ReturnType<typeof fromPath>>, { ok: true }>["value"];

// A registry ref resolves through the API and is checked against its published hash;
// a path is read from disk as it is.
const resolveRule = async (cwd: string, ref: string, version?: string): Promise<Result<Resolved, CliError>> => {
  const parsed = parseRuleRef(ref);
  if (!parsed) return err(cliErr("Usage", { code: "rule.bad_ref", what: `"${ref}" is not a rule`, remedy: "use owner/name, owner/name@1.2.0, or a path such as ./rules/my-rule" }));
  if (parsed.kind === "path") return fromPath(cwd, parsed.path);
  return fromRegistry(parsed.owner, parsed.name, version ?? parsed.version);
};

export { resolveRule };
