import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes");
const word = z.string().min(1).max(64);

// A search is words, filters, or both. Every filter narrows; none of them ranks.
export const searchInputSchema = z.object({
  q: z.string().max(200).default(""),
  owner: slug.optional(),
  library: word.optional(),
  tag: word.optional(),
  linter: word.optional(),
  verified: z.boolean().optional(),
  fixKind: z.enum(["fix", "suggestion", "none"]).optional(),
  limit: z.number().int().min(1).max(50).default(20),
});
