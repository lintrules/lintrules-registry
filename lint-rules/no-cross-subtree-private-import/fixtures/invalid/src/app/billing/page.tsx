import { ProjectCard } from "../projects/_components/project-card"; // expect
import { formatCents } from "~/app/settings/_utils/format-cents"; // expect

export default function BillingPage() {
  return <ProjectCard title={formatCents(1200)} />;
}
