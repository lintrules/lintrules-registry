import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { prompt } from "../../core/terminal/prompt.js";

// Nothing is written until a person says yes, or the command was run with --yes.
const confirmInstall = async (question: string, yes: boolean): Promise<Result<boolean, CliError>> => {
  if (yes) return ok(true);
  const answer = await prompt.confirm(question, false);
  if (answer === null)
    return err(cliErr("Usage", { code: "install.needs_confirmation", what: "nobody is here to confirm the install", remedy: "review the summary above, then rerun with --yes" }));
  return ok(answer);
};

export { confirmInstall };
