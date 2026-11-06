import { createRouter } from "../../trpc";
import { installSync } from "./install-sync";
import { searchDrift } from "./search-drift";

export const cronRouter = createRouter({ searchDrift, installSync });
