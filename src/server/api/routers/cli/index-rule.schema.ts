import { z } from "zod";
import { indexResultSchema } from "../../../indexing/index-commit";
import { repoRefSchema } from "../_utils/repo-ref-schema";

export const indexRuleSchema = {
  input: z.object({ owner: repoRefSchema.owner, repo: repoRefSchema.repo, sha: repoRefSchema.sha }),
  output: z.object({
    owner: z.string(),
    repo: z.string(),
    sha: z.string(),
    // False when another call had already indexed this commit and the stored results were returned.
    indexedNow: z.boolean(),
    results: z.array(indexResultSchema),
  }),
};
