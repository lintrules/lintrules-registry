import { createRouter } from "../../trpc";
import { getRule } from "./get-rule";
import { indexRule } from "./index-rule";
import { listVersions } from "./list-versions";
import { resolveRule } from "./resolve-rule";
import { searchRules } from "./search-rules";

export const cliRouter = createRouter({ resolveRule, indexRule, searchRules, getRule, listVersions });
