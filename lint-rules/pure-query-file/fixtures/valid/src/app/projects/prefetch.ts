import { prefetch, trpc } from "~/trpc/server";

import { projectFeedQuery, projectListQuery } from "./_components/project-list.query";

export function prefetchProjects(teamId: string) {
  prefetch(projectListQuery(trpc, teamId));
  prefetch(projectFeedQuery(trpc, teamId));
}
