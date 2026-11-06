import { z } from "zod";
import { publicProcedure } from "../../trpc";
import { appError } from "../../../result/app-error";
import { err } from "../../../result/result";
import { orTRPCError } from "../../../result/to-trpc-error";
import { searchDrift as countDrift } from "../../../search/search-drift";
import { searchNamespace } from "../../../search/turbopuffer";

// The nightly drift check. Not part of the CLI contract; only the cron route calls it.
export const searchDrift = publicProcedure
  .output(z.object({ database: z.number(), index: z.number(), drift: z.number() }))
  .query(async ({ ctx }) => {
    const ns = searchNamespace();
    return orTRPCError(ns ? await countDrift(ctx.db, ns) : err(appError("Internal", "search is not configured: set TURBOPUFFER_API_KEY, TURBOPUFFER_REGION and TURBOPUFFER_NAMESPACE")));
  });
