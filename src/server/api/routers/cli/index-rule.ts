import { publicProcedure } from "../../trpc";
import { indexCommit } from "../../../indexing/index-commit";
import { orTRPCError } from "../../../result/to-trpc-error";
import { ok } from "../../../result/result";
import { syncIndexed } from "../../../search/sync-indexed";
import { indexRuleSchema } from "./index-rule.schema";

// Lists every rule at one commit of a public GitHub repo, validating each before it can be installed.
export const indexRule = publicProcedure
  .input(indexRuleSchema.input)
  .output(indexRuleSchema.output)
  .mutation(async ({ ctx, input: { owner, repo, sha } }) => {
    const indexed = await indexCommit(ctx.db, owner, repo, sha);
    if (indexed.ok && indexed.value.indexedNow) await syncIndexed(ctx.db, owner, repo, indexed.value.results);
    return orTRPCError(indexed.ok ? ok({ owner, repo, sha, ...indexed.value }) : indexed);
  });
