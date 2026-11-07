import { keepPreviousData } from "@tanstack/react-query";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { webRouter } from "~/server/api/routers/web";

// While new words or a new tab load, the last board stays up.
export const ruleBoardQuery = (trpc: TRPCOptionsProxy<typeof webRouter>, input: { q: string; sort: "all" | "trending" | "new" }) =>
  trpc.leaderboard.queryOptions(input, { placeholderData: keepPreviousData });
