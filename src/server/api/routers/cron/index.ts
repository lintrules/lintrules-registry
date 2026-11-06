import { createRouter } from "../../trpc";
import { searchDrift } from "./search-drift";

export const cronRouter = createRouter({ searchDrift });
