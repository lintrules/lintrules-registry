import Image from "next/image";
import { CopyButton } from "~/components/garden/copy-button";
import { Badge } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { HydrateClient, prefetch, trpc } from "~/trpc/server";
import { RuleBoard } from "./_components/rule-board";
import { ruleBoardQuery } from "./_components/rule-board.query";
import { SearchBox } from "./_components/search-box";
import { SortTabs } from "./_components/sort-tabs";
import { Totals } from "./_components/totals";
import { totalsQuery } from "./_components/totals.query";

const SORTS = ["all", "trending", "new"] as const;
const HERO_COMMAND = "npx @lintrules/cli add <owner>/<repo>";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = one(params.q).slice(0, 200);
  const sort = SORTS.find((s) => s === one(params.sort)) ?? "all";
  prefetch(totalsQuery(trpc));
  prefetch(ruleBoardQuery(trpc, { q, sort }));
  return (
    <HydrateClient>
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-24 sm:px-6">
        <section aria-labelledby="hero-h" className="flex flex-col items-center gap-3.5 pt-6 pb-9 text-center">
          <Image src="/logo.svg" alt="" width={53} height={96} unoptimized priority />
          <h1 id="hero-h" className="font-mono text-5xl font-semibold tracking-tighter sm:text-6xl">
            lintrules<span className="text-primary">.sh</span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Shared lint rules that keep agent-written code tidy. Plant one with a single command. Every rule is checked in ESLint and Oxlint before you can install it.
          </p>
          <Card className="mt-1.5 max-w-full flex-row items-center gap-2.5 py-1.5 pr-1.5 pl-4 font-mono text-sm sm:text-base">
            <span className="text-muted-foreground">$</span>
            <code className="overflow-x-auto whitespace-nowrap">{HERO_COMMAND}</code>
            <CopyButton text={HERO_COMMAND} label="Copy command" />
          </Card>
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <span>Runs in</span>
            <Badge variant="outline">ESLint</Badge>
            <Badge variant="outline">Oxlint</Badge>
          </div>
        </section>
        <Totals />
        <section aria-labelledby="board-h" className="mt-9">
          <h2 id="board-h" className="mb-2.5 font-mono text-sm font-semibold tracking-widest text-muted-foreground uppercase">
            Leaderboard
          </h2>
          <SearchBox q={q} sort={sort} />
          <SortTabs q={q} sort={sort} />
          <RuleBoard q={q} sort={sort} />
        </section>
      </main>
    </HydrateClient>
  );
}
