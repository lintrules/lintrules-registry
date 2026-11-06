"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

export function AuditLog() {
  const trpc = useTRPC();
  const log = useInfiniteQuery(
    trpc.audit.list.infiniteQueryOptions( // expect
      { limit: 20 },
      { getNextPageParam: (last) => last.nextCursor },
    ),
  );
  return <ol>{log.data?.pages.flatMap((p) => p.items).map((e) => <li key={e.id}>{e.action}</li>)}</ol>;
}
