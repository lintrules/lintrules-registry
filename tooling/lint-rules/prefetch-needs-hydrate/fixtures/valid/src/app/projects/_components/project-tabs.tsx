"use client";

import { useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

export function ProjectTabs({ ids }: { ids: string[] }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const prefetch = (id: string) => void queryClient.prefetchQuery(trpc.project.byId.queryOptions({ id }));
  return (
    <nav>
      {ids.map((id) => (
        <button key={id} onMouseEnter={() => prefetch(id)}>
          {id}
        </button>
      ))}
    </nav>
  );
}
