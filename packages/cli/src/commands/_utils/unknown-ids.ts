import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";

const unknownIds = (ids: readonly string[], installed: Readonly<Record<string, unknown>>): Result<void, CliError> => {
  const missing = ids.filter((id) => !(id in installed));
  if (missing.length === 0) return ok(undefined);
  return err(cliErr("Usage", { code: "rule.not_installed", what: `not installed: ${missing.join(", ")}`, remedy: "run `lintrules list` to see installed rules" }));
};

export { unknownIds };
