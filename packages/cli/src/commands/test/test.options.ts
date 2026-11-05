import { cliInput } from "../../core/run/cli-input.js";

const testOptions = cliInput.define({
  usage: "lintrules test [rule-id | ./path]...",
  args: { targets: (z) => z.array(z.string().min(1)).default([]) },
  flags: { offline: { flag: "--offline", help: "skip the npm lookup for each listed library", schema: (z) => z.boolean().default(false) } },
});

export { testOptions };
