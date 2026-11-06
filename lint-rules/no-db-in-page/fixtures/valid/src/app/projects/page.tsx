import type { Project } from "@prisma/client";

import { HydrateClient, prefetch, trpc } from "~/trpc/server";

import { ProjectList } from "./_components/project-list";
import { projectListQuery } from "./_components/project-list.query";

export const PINNED: Project["id"][] = [];

export default async function ProjectsPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  prefetch(projectListQuery(trpc, teamId));
  return (
    <HydrateClient>
      <ProjectList teamId={teamId} />
    </HydrateClient>
  );
}
