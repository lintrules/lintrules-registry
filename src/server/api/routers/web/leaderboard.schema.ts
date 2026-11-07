import { z } from "zod";

export const leaderboardSchema = {
  input: z.object({
    q: z.string().max(200).default(""),
    // All time ranks by installs, Trending by installs over the last seven days, New by first listing.
    sort: z.enum(["all", "trending", "new"]).default("all"),
  }),
  output: z.object({
    rows: z.array(
      z.object({
        owner: z.string(),
        repo: z.string(),
        name: z.string(),
        summary: z.string(),
        verified: z.boolean(),
        installs: z.number(),
        week: z.number(),
      }),
    ),
    // True when search fell back to Postgres, which has no typo tolerance.
    partial: z.boolean(),
  }),
};
