import { cliInput } from "../../core/run/cli-input.js";

const updateOptions = cliInput.define({
  usage: "lintrules update [rule-id]...",
  args: { ids: (z) => z.array(z.string().min(1)).default([]) },
  flags: { yes: { flag: "--yes", help: "update without asking (required when nobody can answer)", schema: (z) => z.boolean().default(false) } },
});

export { updateOptions };
