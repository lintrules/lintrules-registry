"use client";

import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";
import { usageChartQuery } from "./usage-chart.query";

export function UsageChart({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const usage = useQuery(usageChartQuery(trpc, projectId)); // expect
  if (usage.isPending) return <p>Loading...</p>;
  return <svg aria-label="usage">{usage.data?.points.length}</svg>;
}
