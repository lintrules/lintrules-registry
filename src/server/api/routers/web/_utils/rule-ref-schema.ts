import { z } from "zod";
import { repoRefSchema } from "../../_utils/repo-ref-schema";

// A rule page's address, /<owner>/<repo>/<rule>.
export const ruleRefSchema = z.object({
  owner: repoRefSchema.owner,
  repo: repoRefSchema.repo,
  rule: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes"),
});
