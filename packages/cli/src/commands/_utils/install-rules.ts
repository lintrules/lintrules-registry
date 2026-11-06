import { join } from "node:path";
import type { CliError } from "../../core/errors/cli-error.js";
import { ok, type Result } from "../../core/errors/result.js";
import { lockFile } from "./lock-file.js";
import { projectPaths } from "./project-paths.js";
import type { resolveRule } from "./resolve-rule.js";
import { ruleFolder } from "./rule-files.js";

type Resolved = Extract<Awaited<ReturnType<typeof resolveRule>>, { ok: true }>["value"][number];

// Writes each rule's folder, then records it in the lock file.
const installRules = async (cwd: string, rules: readonly Resolved[]): Promise<Result<void, CliError>> => {
  const lock = await lockFile.read(cwd);
  if (!lock.ok) return lock;
  for (const rule of rules) {
    const written = await ruleFolder.write(join(projectPaths(cwd).rulesDir, rule.id), rule.files);
    if (!written.ok) return written;
    lock.value.rules[rule.id] = { source: rule.source, version: rule.version, hash: rule.hash };
  }
  const saved = await lockFile.write(cwd, lock.value);
  return saved.ok ? ok(undefined) : saved;
};

export { installRules };
