#!/usr/bin/env node
import { cac } from "cac";
import { cliErr } from "./core/errors/cli-error.js";
import { err } from "./core/errors/result.js";
import { cliInput } from "./core/run/cli-input.js";
import { run } from "./core/run/run.js";
import { cliVersion } from "./core/system/cli-version.js";
import { addOptions } from "./commands/add/add.options.js";
import { infoOptions } from "./commands/info/info.options.js";
import { initOptions } from "./commands/init/init.options.js";
import { listOptions } from "./commands/list/list.options.js";
import { removeOptions } from "./commands/remove/remove.options.js";
import { searchOptions } from "./commands/search/search.options.js";
import { testOptions } from "./commands/test/test.options.js";
import { updateOptions } from "./commands/update/update.options.js";

const cli = cac("lintrules");
const cwd = process.cwd();

cliInput.command(cli, "init", "Create lint-rules/ and lintrules.lock in this project", initOptions, (input) =>
  run(async () => (await import("./commands/init/index.js")).init(input, cwd)),
);
cliInput.command(cli, "add [...refs]", "Install rules from the registry or a local folder", addOptions, (input) =>
  run(async () => (await import("./commands/add/index.js")).add(input, cwd)),
);
cliInput.command(cli, "update [...ids]", "Update installed rules to their latest version", updateOptions, (input) =>
  run(async () => (await import("./commands/update/index.js")).update(input, cwd)),
);
cliInput.command(cli, "remove [...ids]", "Remove installed rules", removeOptions, (input) =>
  run(async () => (await import("./commands/remove/index.js")).remove(input, cwd)),
);
cliInput.command(cli, "list", "List installed rules and whether their files changed", listOptions, (input) =>
  run(async () => (await import("./commands/list/index.js")).list(input, cwd)),
);
cliInput.command(cli, "search [...words]", "Search the registry for rules", searchOptions, (input) =>
  run(async () => (await import("./commands/search/index.js")).search(input, cwd)),
);
cliInput.command(cli, "info [ref]", "Show what a registry rule can touch before you plant it", infoOptions, (input) =>
  run(async () => (await import("./commands/info/index.js")).showRule(input, cwd)),
);
cliInput.command(cli, "test [...targets]", "Run rules' fixtures on every linter they list", testOptions, (input) =>
  run(async () => (await import("./commands/test/index.js")).test(input, cwd)),
);

// Arguments are declared optional so cac never throws on a missing one; each schema says what is required.
// cac exits 0 on an unknown command; fail loudly instead.
cli.on("command:*", () => {
  void run(async () =>
    err(cliErr("Usage", { code: "cli.unknown_command", what: `unknown command "${cli.args[0] ?? ""}"`, remedy: "run `lintrules --help` for usage" })),
  );
});
cli.help();
cli.version(cliVersion);
cli.parse();
