"use client";

import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";
import { recentRunsQuery } from "./recent-runs.query";
import Skeleton from "./recent-runs.skeleton";

export function RecentRuns() {
  const trpc = useTRPC();
  const runs = useQuery(recentRunsQuery(trpc));
  return (
    <section>
      {runs.isPending ? (
        <Skeleton />
      ) : (
        <ul>
          {runs.data?.map((r) => (
            <li key={r.id}>{r.status}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
