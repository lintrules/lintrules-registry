import { createRouter } from "../../trpc";
import { indexRule } from "./index-rule";
import { resolveRule } from "./resolve-rule";

export const cliRouter = createRouter({ resolveRule, indexRule });
