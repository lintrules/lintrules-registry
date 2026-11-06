"use client";

import { useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "~/trpc/react";
import { threadListQuery } from "./thread-list.query"; // expect

export function ThreadList() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(threadListQuery(trpc));
  return (
    <ul>
      {data.map((t) => (
        <li key={t.id}>{t.subject}</li>
      ))}
    </ul>
  );
}
