"use client";

import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";
import { usageChartQuery } from "./usage-chart.query";
import { UsageChartSkeleton } from "./usage-chart.skeleton";

export function UsageChart({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const usage = useQuery(usageChartQuery(trpc, projectId));
  if (usage.isPending) return <UsageChartSkeleton />;
  return <svg aria-label="usage">{usage.data?.points.length}</svg>;
}
