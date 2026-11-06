import { addOptions } from "./add.options.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { out } from "../../core/terminal/out.js";
import { confirmInstall } from "../_utils/confirm-install.js";
import { describeRule } from "../_utils/describe-rule.js";
import { installRules } from "../_utils/install-rules.js";
import { lockFile } from "../_utils/lock-file.js";
import { markPlanted } from "../_utils/mark-planted.js";
import { resolveRule } from "../_utils/resolve-rule.js";

const add = addOptions.handle(async ({ refs, yes, allowUnverified }, cwd: string): Promise<Result<void, CliError>> => {
  const lock = await lockFile.read(cwd);
  if (!lock.ok) return lock;
  const resolved = [];
  for (const ref of refs) {
    const rules = await resolveRule(cwd, ref);
    if (!rules.ok) return rules;
    for (const rule of rules.value) {
      const installed = lock.value.rules[rule.id] ?? resolved.find((r) => r.id === rule.id);
      if (installed)
        return err(cliErr("Usage", { code: "add.already_installed", what: `${rule.id} is already installed from ${installed.source}`, remedy: `run \`lintrules update ${rule.id}\`, or \`lintrules remove ${rule.id}\` first` }));
      resolved.push(rule);
    }
  }

  for (const rule of resolved) {
    out.heading(`${rule.id}@${rule.version} from ${rule.source}`);
    for (const l of describeRule(rule)) out.info(l);
  }
  const unverified = resolved.flatMap((r) => (r.origin && !r.origin.verified ? [r.origin.owner] : []));
  const question = resolved.length === 1 ? "Install this rule?" : `Install these ${resolved.length} rules?`;
  const confirmed = await confirmInstall(question, { yes, allowUnverified, unverified });
  if (!confirmed.ok) return confirmed;
  if (!confirmed.value) {
    out.info("Nothing installed.");
    return ok(undefined);
  }

  const installed = await installRules(cwd, resolved);
  if (!installed.ok) return installed;
  await markPlanted(cwd, resolved);
  for (const rule of resolved) out.success(`installed ${rule.id}@${rule.version} into lint-rules/${rule.id}`);
  out.hint("review lint-rules/ in your next commit; it runs on every lint");
  return ok(undefined);
});

export { add };
