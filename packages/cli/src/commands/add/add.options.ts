import { cliInput } from "../../core/run/cli-input.js";

const addOptions = cliInput.define({
  usage: "lintrules add <owner/repo[/rule[@version]] | ./path>...",
  args: { refs: (z) => z.array(z.string().min(1)).min(1) },
  flags: {
    yes: { flag: "--yes", help: "install without asking (required when nobody can answer)", schema: (z) => z.boolean().default(false) },
    allowUnverified: {
      flag: "--allow-unverified",
      help: "skip the second question for owners who are not verified gardeners (required with --yes when nobody can answer)",
      schema: (z) => z.boolean().default(false),
    },
  },
});

export { addOptions };
