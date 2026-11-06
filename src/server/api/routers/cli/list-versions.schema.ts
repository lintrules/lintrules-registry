import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes");

export const listVersionsSchema = {
  input: z.object({ owner: slug, name: slug }),
  output: z.object({
    versions: z.array(z.object({ version: z.string(), hash: z.string(), publishedAt: z.string() })),
  }),
};
