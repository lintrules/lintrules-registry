import { z } from "zod";
import { ruleRefSchema } from "./_utils/rule-ref-schema";

export const ruleActivitySchema = {
  input: ruleRefSchema,
  output: z.object({
    // The first UTC day of the window, YYYY-MM-DD; `counts` holds one entry per day from it to today.
    start: z.string(),
    counts: z.array(z.number()),
    // Plants counted before the window, so a growth line can start from the right height.
    before: z.number(),
  }),
};
