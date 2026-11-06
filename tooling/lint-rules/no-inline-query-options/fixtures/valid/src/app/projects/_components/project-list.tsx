"use client";

import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";
import { projectListQuery } from "./project-list.query";
import { ProjectListSkeleton } from "./project-list.skeleton";

export function ProjectList({ teamId }: { teamId: string }) {
  const trpc = useTRPC();
  const projects = useQuery(projectListQuery(trpc, teamId));
  if (projects.isPending) return <ProjectListSkeleton />;
  return (
    <ul>
      {projects.data?.map((p) => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  );
}
