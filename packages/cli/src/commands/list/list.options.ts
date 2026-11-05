import { cliInput } from "../../core/run/cli-input.js";

const listOptions = cliInput.define({
  usage: "lintrules list [--json]",
  flags: { json: { flag: "--json", help: "print the installed rules as JSON", schema: (z) => z.boolean().default(false) } },
});

export { listOptions };
