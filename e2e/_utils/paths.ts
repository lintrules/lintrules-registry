import { join, resolve } from "node:path";

export const ROOT = resolve(import.meta.dirname, "../..");
export const CLI_BIN = join(ROOT, "packages/cli/dist/bin.js");
export const FIXTURE_REGISTRY = join(ROOT, "e2e/fixtures/registry");
