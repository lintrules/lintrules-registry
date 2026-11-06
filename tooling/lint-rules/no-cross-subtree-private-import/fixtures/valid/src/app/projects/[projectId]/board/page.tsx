import { ProjectCard } from "../../_components/project-card";
import { AppShell } from "~/app/_components/app-shell";
import { api } from "~/trpc/server";

export default async function BoardPage() {
  const project = await api.project.byId({ id: "p1" });
  return (
    <AppShell>
      <ProjectCard title={project.name} />
    </AppShell>
  );
}
