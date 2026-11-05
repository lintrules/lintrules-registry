import { publicProcedure } from "../../trpc";
import { toTRPCError } from "../../../result/to-trpc-error";
import { readPublishedRule } from "./_utils/read-published-rule";
import { resolveRuleSchema } from "./resolve-rule.schema";

export const resolveRule = publicProcedure
  .input(resolveRuleSchema.input)
  .output(resolveRuleSchema.output)
  .query(async ({ input }) => {
    const found = await readPublishedRule(input.owner, input.name, input.version);
    if (!found.ok) throw toTRPCError(found.error);
    return found.value;
  });
