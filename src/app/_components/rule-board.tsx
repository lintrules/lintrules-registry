"use client";

import { useQuery } from "@tanstack/react-query";
import { Leaderboard } from "~/components/garden/leaderboard";
import { useTRPC } from "~/trpc/react";
import { ruleBoardQuery } from "./rule-board.query";
import { RuleBoardSkeleton } from "./rule-board.skeleton";

type Props = { q: string; sort: "all" | "trending" | "new" };

const emptyText = ({ q, sort }: Props) =>
  q.trim()
    ? "No rules match. Nothing to weed here yet."
    : sort === "trending"
      ? "Nothing was planted this week yet."
      : "The garden is empty. Plant the first rule with npx @lintrules/cli add <owner>/<repo>.";

// The leaderboard for the words and tab in the URL. While new words load, the last board stays.
export function RuleBoard(props: Props) {
  const trpc = useTRPC();
  const { data: board } = useQuery(ruleBoardQuery(trpc, props));
  if (!board) return <RuleBoardSkeleton />;
  return (
    <>
      <Leaderboard rows={board.rows} empty={emptyText(props)} />
      {board.partial ? <p className="mt-2 text-xs text-muted-foreground">Search answered from the database, so a typo may miss.</p> : null}
    </>
  );
}
