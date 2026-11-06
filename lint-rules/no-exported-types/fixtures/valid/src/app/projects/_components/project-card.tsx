import type { RouterOutputs } from "~/trpc/react";

type ProjectCardProps = { project: RouterOutputs["project"]["list"][number] };

export function ProjectCard({ project }: ProjectCardProps) {
  return <article>{project.name}</article>;
}
