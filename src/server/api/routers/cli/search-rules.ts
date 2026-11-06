import { publicProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { searchRules as search } from "../../../search/search-rules";
import { searchNamespace } from "../../../search/turbopuffer";
import { searchRulesSchema } from "./search-rules.schema";

export const searchRules = publicProcedure
  .input(searchRulesSchema.input)
  .output(searchRulesSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await search(ctx.db, searchNamespace(), input)));
