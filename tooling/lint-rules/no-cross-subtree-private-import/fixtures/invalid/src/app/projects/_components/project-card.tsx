import {
  useTeamMembers,
} from "../../settings/team/_hooks/use-team-members"; // expect

export function ProjectCard({ title }: { title: string }) {
  const members = useTeamMembers();
  return <article>{title} ({members.length})</article>;
}
