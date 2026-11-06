import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";

export function useProjectDetail(id: string) {
  const trpc = useTRPC(); // expect
  return useQuery(trpc.project.byId.queryOptions({ id })); // expect
}

export function ProjectName({ id }: { id: string }) {
  const project = useProjectDetail(id); // expect
  return <h1>{project.data?.name}</h1>; // expect
}
