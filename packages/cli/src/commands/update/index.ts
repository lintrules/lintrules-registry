import { updateOptions } from "./update.options.js";
import { type CliError } from "../../core/errors/cli-error.js";
import { ok, type Result } from "../../core/errors/result.js";
import { out } from "../../core/terminal/out.js";
import { confirmInstall } from "../_utils/confirm-install.js";
import { describeRule } from "../_utils/describe-rule.js";
import { installRules } from "../_utils/install-rules.js";
import { lockFile } from "../_utils/lock-file.js";
import { markPlanted } from "../_utils/mark-planted.js";
import { resolveRule } from "../_utils/resolve-rule.js";
import { unknownIds } from "../_utils/unknown-ids.js";
import { join } from "node:path";
import { projectPaths } from "../_utils/project-paths.js";
import { ruleFolder } from "../_utils/rule-files.js";

const update = updateOptions.handle(async ({ ids, yes }, cwd: string): Promise<Result<void, CliError>> => {
  const lock = await lockFile.read(cwd);
  if (!lock.ok) return lock;
  const known = unknownIds(ids, lock.value.rules);
  if (!known.ok) return known;
  const targets = ids.length > 0 ? ids : Object.keys(lock.value.rules);
  if (targets.length === 0) {
    out.info("No rules installed. Add one with `lintrules add owner/repo`.");
    return ok(undefined);
  }

  const changed = [];
  for (const id of targets) {
    const entry = lock.value.rules[id]!;
    // A registry source names one rule, so this re-reads (and on a new commit, re-indexes) the repo's head.
    const resolved = await resolveRule(cwd, entry.source);
    if (!resolved.ok) return resolved;
    const latest = resolved.value.find((r) => r.id === id) ?? resolved.value[0]!;
    const local = await ruleFolder.read(join(projectPaths(cwd).rulesDir, id));
    const edited = (local.ok ? ruleFolder.hash(local.value) : null) !== entry.hash;
    if (latest.hash === entry.hash && !edited) out.success(`${id}@${entry.version} is up to date`);
    else {
      if (edited) out.warn(`lint-rules/${id} changed since it was installed; updating replaces those edits`);
      changed.push({ from: entry.version, rule: latest });
    }
  }
  if (changed.length === 0) return ok(undefined);

  for (const { from, rule } of changed) {
    out.heading(from === rule.version ? `${rule.id}: restore ${rule.version} from ${rule.source}` : `${rule.id}: ${from} → ${rule.version} from ${rule.source}`);
    for (const l of describeRule(rule)) out.info(l);
  }
  const confirmed = await confirmInstall(changed.length === 1 ? "Apply this update?" : `Apply these ${changed.length} updates?`, { yes });
  if (!confirmed.ok) return confirmed;
  if (!confirmed.value) {
    out.info("Nothing updated.");
    return ok(undefined);
  }
  const installed = await installRules(cwd, changed.map((c) => c.rule));
  if (!installed.ok) return installed;
  await markPlanted(cwd, changed.map((c) => c.rule));
  for (const { from, rule } of changed)
    out.success(from === rule.version ? `restored ${rule.id}@${rule.version}` : `updated ${rule.id} ${from} → ${rule.version}`);
  return ok(undefined);
});

export { update };
