import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { webRouter } from "~/server/api/routers/web";

export const ownerRulesQuery = (trpc: TRPCOptionsProxy<typeof webRouter>, owner: string) => trpc.owner.queryOptions({ owner });
