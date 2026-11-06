import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import type { AppRouter } from "~/server/api/root";

type Trpc = TRPCOptionsProxy<AppRouter>;

export const projectListQuery = (trpc: Trpc, teamId: string) =>
  trpc.project.list.queryOptions({ teamId }, { staleTime: 30_000 });

export const projectFeedQuery = (trpc: Trpc, teamId: string) =>
  trpc.project.feed.infiniteQueryOptions({ teamId }, { getNextPageParam: (last) => last.nextCursor });
