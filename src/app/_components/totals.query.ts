import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { webRouter } from "~/server/api/routers/web";

export const totalsQuery = (trpc: TRPCOptionsProxy<typeof webRouter>) => trpc.totals.queryOptions();
