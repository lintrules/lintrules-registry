import "server-only";

import { dehydrate, type FetchQueryOptions, HydrationBoundary, type QueryKey } from "@tanstack/react-query";
import { TRPCError } from "@trpc/server";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { notFound } from "next/navigation";
import { cache } from "react";
import type * as React from "react";
import { webRouter } from "~/server/api/routers/web";
import { createTRPCContext } from "~/server/api/trpc";
import { createQueryClient } from "./query-client";

// One query client per request, shared by every prefetch on the page and by HydrateClient.
const getQueryClient = cache(createQueryClient);

// The same options proxy the browser gets from useTRPC, calling procedures in process.
const trpc = createTRPCOptionsProxy({ ctx: createTRPCContext, router: webRouter, queryClient: getQueryClient });

// Waits for every query the page started, together, then hands their results to the browser. The
// first HTML then holds the data, also for readers without JavaScript: React moves a large Suspense
// boundary out of line behind a script, so pages render skeletons with useQuery instead of suspending.
async function HydrateClient({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  await Promise.all(queryClient.getQueryCache().getAll().map((q) => q.promise?.then(() => undefined, () => undefined)));
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}

// Starts a query without waiting for it, so every query on a page runs at once.
const prefetch = <T, E, K extends QueryKey>(options: FetchQueryOptions<T, E, T, K>) => {
  void getQueryClient().prefetchQuery(options);
};

// Waits for the query that decides whether the page exists, so a missing or malformed address
// answers 404 before any HTML is sent.
const requireFound = async <T, E, K extends QueryKey>(options: FetchQueryOptions<T, E, T, K>) => {
  const missing = await getQueryClient()
    .fetchQuery(options)
    .then(
      () => false,
      (e: unknown) => e instanceof TRPCError && (e.code === "NOT_FOUND" || e.code === "BAD_REQUEST"),
    );
  if (missing) notFound();
};

export { HydrateClient, prefetch, requireFound, trpc };
