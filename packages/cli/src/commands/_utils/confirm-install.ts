import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { out } from "../../core/terminal/out.js";
import { prompt } from "../../core/terminal/prompt.js";

type Consent = { readonly yes: boolean; readonly allowUnverified?: boolean; readonly unverified?: readonly string[] };

const UNVERIFIED_REMEDY = "review the summary above, then rerun with --yes --allow-unverified";

// Nothing is written until a person says yes, or the command was run with --yes. Rules from an owner
// who is not a verified gardener need a second yes, or --allow-unverified.
const confirmInstall = async (question: string, consent: Consent): Promise<Result<boolean, CliError>> => {
  const unverified = consent.allowUnverified ? [] : [...new Set(consent.unverified ?? [])];
  for (const owner of new Set(consent.unverified ?? [])) out.warn(`${owner} is not a verified gardener`);
  if (unverified.length > 0 && !prompt.interactive() && !consent.yes)
    return err(cliErr("Usage", { code: "install.needs_confirmation", what: "nobody is here to confirm the install", remedy: UNVERIFIED_REMEDY }));
  const first = consent.yes ? true : await prompt.confirm(question, false);
  if (first === null)
    return err(cliErr("Usage", { code: "install.needs_confirmation", what: "nobody is here to confirm the install", remedy: "review the summary above, then rerun with --yes" }));
  if (!first || unverified.length === 0) return ok(first);
  const second = await prompt.confirm(`${unverified.join(", ")} ${unverified.length === 1 ? "is" : "are"} not verified. Install anyway?`, false);
  if (second === null)
    return err(
      cliErr("Usage", {
        code: "install.unverified_gardener",
        what: `${unverified.join(", ")} ${unverified.length === 1 ? "is" : "are"} not a verified gardener, and nobody is here to confirm`,
        remedy: UNVERIFIED_REMEDY,
      }),
    );
  return ok(second);
};

export { confirmInstall };
