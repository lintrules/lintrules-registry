import { prefetch, trpc } from "~/trpc/server";

export function prefetchProjects(teamId: string) {
  prefetch(trpc.project.list.queryOptions({ teamId }));
  prefetch(trpc.project.feed.infiniteQueryOptions({ teamId }));
}
