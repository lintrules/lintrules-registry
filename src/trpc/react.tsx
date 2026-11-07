"use client";

import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import { useState } from "react";
import type * as React from "react";
import type { webRouter } from "~/server/api/routers/web";
import { createQueryClient } from "./query-client";

const { TRPCProvider, useTRPC } = createTRPCContext<typeof webRouter>();

// One client for the browser's lifetime; the server makes one per request so users never share a cache.
const browser: { client: QueryClient | null } = { client: null };

function TRPCReactProvider({ children }: { children: React.ReactNode }) {
  const queryClient = typeof window === "undefined" ? createQueryClient() : (browser.client ??= createQueryClient());
  const [trpcClient] = useState(() => createTRPCClient<typeof webRouter>({ links: [httpLink({ url: "/api/trpc" })] }));
  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}

export { TRPCReactProvider, useTRPC };
