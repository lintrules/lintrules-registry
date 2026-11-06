import { db } from "~/server/db"; // expect

export default async function ProjectsPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const projects = await db.project.findMany({ where: { teamId } });
  return (
    <ul>
      {projects.map((p) => (
        <li key={p.id}>{p.name}</li>
      ))}
    </ul>
  );
}
