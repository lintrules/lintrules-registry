"use client";

import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

export function PlanSummary() {
  const trpc = useTRPC();
  const plan = useQuery(trpc.billing.currentPlan.queryOptions()); // expect
  return <p>{plan.data?.name}</p>;
}
