"use client";

import { api } from "~/trpc/react";

export function ProjectList() {
  const { data: projects } = api.project.list.useQuery();
  const names = projects?.map((project) => project.name) ?? [];
  return (
    <ul>
      {names.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}
