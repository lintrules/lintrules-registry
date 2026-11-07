import { z } from "zod";
import { repoRefSchema } from "../_utils/repo-ref-schema";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes");

export const listVersionsSchema = {
  input: z.object({ owner: repoRefSchema.owner, repo: repoRefSchema.repo, rule: slug }),
  output: z.object({
    versions: z.array(z.object({ version: z.string(), hash: z.string(), publishedAt: z.string() })),
  }),
};
