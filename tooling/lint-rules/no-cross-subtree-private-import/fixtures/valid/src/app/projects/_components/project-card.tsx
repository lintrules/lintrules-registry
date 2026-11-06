import { Card } from "~/components/ui/card";
import { cardTitle } from "./_utils/card-title";

export function ProjectCard({ title }: { title: string }) {
  return <Card>{cardTitle(title)}</Card>;
}
