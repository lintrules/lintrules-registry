import { cliInput } from "../../core/run/cli-input.js";

const removeOptions = cliInput.define({
  usage: "lintrules remove <rule-id>...",
  args: { ids: (z) => z.array(z.string().min(1)).min(1) },
});

export { removeOptions };
