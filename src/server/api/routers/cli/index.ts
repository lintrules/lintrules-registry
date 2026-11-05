import { createRouter } from "../../trpc";
import { resolveRule } from "./resolve-rule";

export const cliRouter = createRouter({ resolveRule });
