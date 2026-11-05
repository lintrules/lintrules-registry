import { exitCodeFor, type CliError } from "../errors/cli-error.js";
import type { Result } from "../errors/result.js";
import { settle } from "../errors/settle.js";
import { out } from "../terminal/out.js";

// The one edge every command ends at: print the error, set the exit code. Never process.exit, which
// can cut off piped output.
const run = async <T>(fn: () => Promise<Result<T, CliError>>): Promise<void> => {
  const result = await settle(fn);
  if (!result.ok) {
    out.error(result.error);
    process.exitCode = exitCodeFor(result.error);
  }
};

export { run };
