import { z } from "zod";
import { repoRefSchema } from "../_utils/repo-ref-schema";

export const ownerSchema = {
  input: z.object({ owner: repoRefSchema.owner }),
  output: z.object({
    owner: z.string(),
    verified: z.boolean(),
    installs: z.number(),
    week: z.number(),
    rules: z.array(z.object({ repo: z.string(), name: z.string(), summary: z.string(), version: z.string(), installs: z.number(), week: z.number() })),
  }),
};
