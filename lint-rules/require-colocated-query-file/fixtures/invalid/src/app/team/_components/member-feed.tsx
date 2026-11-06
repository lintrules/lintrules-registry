"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

const PAGE_SIZE = 25;

export function MemberFeed({ teamId }: { teamId: string }) {
  const trpc = useTRPC();
  const members = useInfiniteQuery({ // expect
    ...trpc.team.members.infiniteQueryOptions({ teamId, limit: PAGE_SIZE }),
    getNextPageParam: (last) => last.nextCursor,
  });
  return <ul>{members.data?.pages.flatMap((p) => p.items).map((m) => <li key={m.id}>{m.name}</li>)}</ul>;
}
