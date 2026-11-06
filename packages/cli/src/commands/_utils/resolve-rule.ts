import { relative, resolve, sep } from "node:path";
import { callRegistry } from "../../clients/registry-api/registry-api.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { parseJson } from "../../core/json/parse-json.js";
import { out } from "../../core/terminal/out.js";
import { parseRuleRef } from "./rule-ref.js";
import { ruleFolder } from "./rule-files.js";
import { ruleManifestSchema } from "./rule-manifest.js";

// Indexing runs the validator over every rule in the commit, so it gets far longer than a lookup.
const INDEX_TIMEOUT_MS = 300_000;

// Where a registry rule came from and whether its owner is a verified gardener; null for a local folder.
type Origin = { owner: string; repo: string; name: string; verified: boolean } | null;

type RepoRef = { owner: string; repo: string; rule: string | undefined; version: string | undefined };

const lookup = (ref: RepoRef, sha?: string) =>
  callRegistry("resolveRule", { owner: ref.owner, repo: ref.repo, ...(ref.rule ? { rule: ref.rule } : {}), ...(ref.version ? { version: ref.version } : {}), ...(sha ? { sha } : {}) });

// Asks the registry for a repo's rules at its default branch head. A commit it has never seen is
// indexed first: fetched from GitHub and validated on the server, then looked up again by its sha.
const fromRegistry = async (ref: RepoRef) => {
  const name = `${ref.owner}/${ref.repo}${ref.rule ? `/${ref.rule}` : ""}`;
  const first = await out.task(`resolving ${name}`, () => lookup(ref));
  if (!first.ok) return first;
  const found = await (async () => {
    if (first.value.indexed) return first;
    out.step(`indexing ${ref.owner}/${ref.repo}@${first.value.sha.slice(0, 7)}`);
    const indexed = await out.task("validating its rules", () =>
      callRegistry("indexRule", { owner: ref.owner, repo: ref.repo, sha: first.value.sha }, { timeoutMs: INDEX_TIMEOUT_MS }),
    );
    if (!indexed.ok) return indexed;
    return lookup(ref, first.value.sha);
  })();
  if (!found.ok) return found;
  const { rules, rejected } = found.value;
  for (const r of rejected) {
    out.warn(`${ref.owner}/${ref.repo}/${r.rule}${r.version ? `@${r.version}` : ""} did not pass validation, so it is not listed`);
    for (const p of r.problems) out.info(p, { indent: 1 });
  }
  if (rules.length === 0)
    return err(
      cliErr("Upstream", {
        code: "rule.rejected",
        what: ref.rule ? `${name} did not pass validation` : `${name} has no rule that passed validation`,
        remedy: "fix what is listed above in the repo and push; `lintrules test` shows the same report locally",
      }),
    );
  const resolved = [];
  for (const rule of rules) {
    if (ruleFolder.hash(rule.files) !== rule.hash)
      return err(cliErr("Integrity", { code: "rule.hash_mismatch", what: `${ref.owner}/${ref.repo}/${rule.name}@${rule.version} does not match its published hash`, remedy: "retry; if it happens again, do not install this rule and report it" }));
    resolved.push({
      id: rule.manifest.id,
      version: rule.version,
      source: `${ref.owner}/${ref.repo}/${rule.name}`,
      hash: rule.hash,
      files: rule.files,
      manifest: { ...rule.manifest, version: rule.version },
      origin: { owner: ref.owner, repo: ref.repo, name: rule.name, verified: found.value.gardener.verified },
    });
  }
  return ok(resolved);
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
  return ok([{ id: manifest.data.id, version: manifest.data.version, source: source.startsWith(".") ? source : `./${source}`, hash: ruleFolder.hash(read.value), files: read.value, manifest: manifest.data, origin: null as Origin }]);
};

type Resolved = Extract<Awaited<ReturnType<typeof fromPath>>, { ok: true }>["value"][number];

// A registry ref resolves through the API (one rule, or every rule in the repo) and each is checked
// against its published hash; a path is read from disk as it is.
const resolveRule = async (cwd: string, ref: string): Promise<Result<Resolved[], CliError>> => {
  const parsed = parseRuleRef(ref);
  if (!parsed)
    return err(cliErr("Usage", { code: "rule.bad_ref", what: `"${ref}" is not a rule`, remedy: "use owner/repo, owner/repo/rule, owner/repo/rule@1.2.0, or a path such as ./rules/my-rule" }));
  if (parsed.kind === "path") return fromPath(cwd, parsed.path);
  return fromRegistry(parsed);
};

export { resolveRule };
