import { createRequire } from "node:module";

const pkg: unknown = createRequire(import.meta.url)("../../../package.json");
const version = typeof pkg === "object" && pkg !== null && "version" in pkg ? pkg.version : undefined;

const cliVersion = typeof version === "string" ? version : "0.0.0";

export { cliVersion };
