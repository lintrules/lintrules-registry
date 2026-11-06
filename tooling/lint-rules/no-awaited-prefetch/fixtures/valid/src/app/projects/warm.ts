import type { QueryClient } from "@tanstack/react-query";

export function warmProjects(queryClient: QueryClient, teamId: string) {
  void queryClient.prefetchQuery({ queryKey: ["projects", teamId], queryFn: () => loadProjects(teamId) });
}

async function loadProjects(teamId: string) {
  const res = await fetch(`/api/teams/${teamId}/projects`);
  return (await res.json()) as { id: string }[];
}
