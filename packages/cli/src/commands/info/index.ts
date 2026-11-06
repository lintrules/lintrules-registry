import { infoOptions } from "./info.options.js";
import { callRegistry } from "../../clients/registry-api/registry-api.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { out } from "../../core/terminal/out.js";
import { describeRule } from "../_utils/describe-rule.js";
import { parseRuleRef } from "../_utils/rule-ref.js";

// The capability panel `add` shows before asking, as text, plus what the registry knows about the rule.
const showRule = infoOptions.handle(async ({ ref, json }, _cwd: string): Promise<Result<void, CliError>> => {
  const parsed = parseRuleRef(ref);
  if (parsed?.kind !== "registry" || !parsed.rule)
    return err(
      cliErr("Usage", { code: "info.bad_ref", what: `"${ref}" is not a registry rule`, remedy: "use owner/repo/rule or owner/repo/rule@1.2.0, such as lintrules/lintrules/no-em-dash" }),
    );
  const { owner, repo, rule: name, version } = parsed;
  const id = `${owner}/${repo}/${name}`;
  const found = await out.task(`looking up ${id}`, () => callRegistry("getRule", { owner, repo, rule: name, ...(version ? { version } : {}) }));
  if (!found.ok) return found;
  const rule = found.value;
  if (json) {
    out.data(JSON.stringify(rule, null, 2));
    return ok(undefined);
  }
  const { manifest } = rule;
  out.heading(`${id}@${rule.version}`);
  for (const l of describeRule(rule)) out.info(l);
  if (manifest.helpers.length === 0) out.info("helpers: none, it reads only the file's syntax");
  out.info(`languages: ${manifest.languages.join(", ")}`);
  if (manifest.tags.length) out.info(`tags: ${manifest.tags.join(", ")}`);
  if (manifest.libraries.length) out.info(`libraries: ${manifest.libraries.join(", ")}`);
  out.info(`files: ${rule.files.map((f) => f.path).join(", ")}`);
  out.info(`installs: ${rule.installs}`);
  out.info(`gardener: ${owner}${rule.verified ? " (verified)" : ""}`);
  out.info(`versions: ${rule.versions.join(", ")}`);
  out.hint(`plant it with \`lintrules add ${id}${version ? `@${rule.version}` : ""}\``);
  return ok(undefined);
});

export { showRule };
