import { z } from "zod";

// A GitHub owner and repo, lowercased: GitHub matches both case-insensitively, so the registry
// keeps one spelling.
export const repoRefSchema = {
  owner: z.string().regex(/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/, "use the GitHub owner in lowercase, such as lintrules"),
  repo: z
    .string()
    .regex(/^[a-z0-9._-]{1,100}$/, "use the GitHub repo name in lowercase, such as lintrules")
    .refine((r) => r !== "." && r !== "..", "use the GitHub repo name"),
  sha: z.string().regex(/^[0-9a-f]{40}$/, "use a full 40-character commit sha"),
};
