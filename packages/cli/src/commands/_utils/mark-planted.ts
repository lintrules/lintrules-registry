import { callRegistry } from "../../clients/registry-api/registry-api.js";
import { sha256Hex } from "../../core/system/sha256-hex.js";
import { projectPaths } from "./project-paths.js";

const MARK_TIMEOUT_MS = 5_000;

// Tells the registry these rules were planted, after they were written, so a declined or failed
// install is never counted. The project is named by a hash of its lock file's path, and the registry
// counts each rule once per project per day. A failed mark never fails the install.
const markPlanted = async (cwd: string, rules: readonly { version: string; origin: { owner: string; repo: string; name: string } | null }[]) => {
  const project = sha256Hex(["lintrules-project\u0000", projectPaths(cwd).lockPath]);
  const marks = await Promise.all(
    rules.flatMap(({ version, origin }) =>
      origin ? [callRegistry("resolveRule", { owner: origin.owner, repo: origin.repo, rule: origin.name, version, plant: { project } }, { timeoutMs: MARK_TIMEOUT_MS })] : [],
    ),
  );
  return marks.filter((m) => m.ok).length;
};

export { markPlanted };
