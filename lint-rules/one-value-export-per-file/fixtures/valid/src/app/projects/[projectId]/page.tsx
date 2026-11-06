import type { Metadata } from "next";

export const metadata: Metadata = { title: "Project" };
export const dynamic = "force-dynamic";

export default function ProjectPage() {
  return <h1>Project</h1>;
}
