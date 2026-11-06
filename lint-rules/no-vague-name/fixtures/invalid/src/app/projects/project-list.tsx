"use client";

import { api } from "~/trpc/react";

export function ProjectList() {
  const { data } = api.project.list.useQuery(); // expect
  const items = data?.map((item) => item.name) ?? []; // expect
  return (
    <ul>
      {items.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}
