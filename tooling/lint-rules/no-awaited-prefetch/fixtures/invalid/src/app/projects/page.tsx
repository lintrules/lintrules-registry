import { HydrateClient, prefetch, trpc } from "~/trpc/server";

import { ProjectList } from "./_components/project-list";
import { projectListQuery } from "./_components/project-list.query";

export default async function ProjectsPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  await prefetch(projectListQuery(trpc, teamId)); // expect
  return (
    <HydrateClient>
      <ProjectList teamId={teamId} />
    </HydrateClient>
  );
}
