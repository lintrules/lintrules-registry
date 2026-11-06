import { z } from "zod";
import { searchInputSchema } from "../../../search/search-input-schema";

export const searchRulesSchema = {
  input: searchInputSchema,
  output: z.object({
    results: z.array(
      z.object({
        owner: z.string(),
        repo: z.string(),
        name: z.string(),
        summary: z.string(),
        verified: z.boolean(),
        installs: z.number(),
        fixKind: z.enum(["fix", "suggestion", "none"]),
        linters: z.array(z.string()),
        tags: z.array(z.string()),
        libraries: z.array(z.string()),
      }),
    ),
    // "database" means the index was down or slow and Postgres answered, without typo tolerance.
    source: z.enum(["index", "database"]),
    partial: z.boolean(),
  }),
};
