import { cliErr, type CliError } from "./cli-error.js";
import { err, type Result } from "./result.js";

const crashed = (cause: unknown): CliError =>
  cliErr("Internal", {
    code: "cli.crash",
    what: "lintrules hit an unexpected error",
    cause,
    remedy: "Rerun with LINTRULES_DEBUG=1 to see the full error, and report it with that output.",
  });

const settle = async <T>(fn: () => Promise<Result<T, CliError>>): Promise<Result<T, CliError>> => {
  try {
    return await fn();
  } catch (e) {
    return err(crashed(e));
  }
};

export { settle };
