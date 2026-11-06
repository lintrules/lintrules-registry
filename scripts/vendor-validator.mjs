import { execFileSync } from "node:child_process";
import { lstatSync, realpathSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

// Vercel builds only. The validator is linked from ../lintrules and imported at runtime, so tracing
// cannot follow it. Swap the link for a copy with its production dependencies (native ast-grep and
// Oxlint for this platform, QuickJS wasm) inside it, which outputFileTracingIncludes ships.
const ROOT = join(import.meta.dirname, "..");
const link = join(ROOT, "node_modules", "@lintrules", "validator");

if (!lstatSync(link).isSymbolicLink()) {
  console.log("vendor-validator: node_modules/@lintrules/validator is already a copy.");
} else {
  const workspace = join(realpathSync(link), "..", "..");
  const staged = join(ROOT, "node_modules", ".lintrules-validator");
  rmSync(staged, { recursive: true, force: true });
  execFileSync("pnpm", ["--filter", "@lintrules/validator", "deploy", "--legacy", "--prod", "--config.node-linker=hoisted", staged], { cwd: workspace, stdio: "inherit" });
  rmSync(join(staged, "node_modules", ".bin"), { recursive: true, force: true });
  rmSync(link);
  renameSync(staged, link);
  console.log(`vendor-validator: copied the validator from ${workspace} into node_modules/@lintrules/validator.`);
}
