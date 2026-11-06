import { cliInput } from "../../core/run/cli-input.js";

const infoOptions = cliInput.define({
  usage: "lintrules info <owner/repo/rule[@version]> [--json]",
  args: { ref: (z) => z.string().min(1) },
  flags: { json: { flag: "--json", help: "print everything the registry knows about the rule as JSON", schema: (z) => z.boolean().default(false) } },
});

export { infoOptions };
