import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { webRouter } from "~/server/api/routers/web";

export const ruleDetailsQuery = (trpc: TRPCOptionsProxy<typeof webRouter>, ref: { owner: string; repo: string; rule: string }) => trpc.rule.queryOptions(ref);
