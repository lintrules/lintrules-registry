import { z } from "zod";
import { ruleManifestSchema } from "../registry/rule-manifest-schema";

// What search and `info` read from lintrule.json: the served fields plus the lists people filter by.
export const searchManifestSchema = ruleManifestSchema.extend({
  tags: z.array(z.string()).default([]),
  libraries: z.array(z.string()).default([]),
});
