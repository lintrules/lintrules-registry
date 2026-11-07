import { z } from "zod";

export const totalsSchema = {
  input: z.void(),
  output: z.object({
    // Plants over the last seven UTC days, from InstallDay.
    plantedThisWeek: z.number(),
    // Rules with at least one valid version.
    rules: z.number(),
    verifiedGardeners: z.number(),
  }),
};
