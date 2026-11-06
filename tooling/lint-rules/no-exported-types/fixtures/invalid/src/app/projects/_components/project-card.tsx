export type ProjectCardProps = { // expect
  title: string;
  memberCount: number;
};

export interface ProjectBadge { // expect
  label: string;
}

export function ProjectCard({ title, memberCount }: ProjectCardProps) {
  return <article>{title} ({memberCount})</article>;
}
