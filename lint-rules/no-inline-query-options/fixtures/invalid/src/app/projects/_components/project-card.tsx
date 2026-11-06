"use client";

import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

export function ProjectCard({ id }: { id: string }) {
  const trpc = useTRPC();
  const project = useQuery(trpc.project.byId.queryOptions({ id })); // expect
  return <article>{project.data?.name}</article>;
}
