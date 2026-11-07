"use client";

import { useQuery } from "@tanstack/react-query";
import { formatCount } from "~/components/garden/format-count";
import { VerifiedCheck } from "~/components/garden/verified-check";
import { PrefetchLink } from "~/components/prefetch-link";
import { Card } from "~/components/ui/card";
import { useTRPC } from "~/trpc/react";
import { ownerRulesQuery } from "./owner-rules.query";
import { OwnerRulesSkeleton } from "./owner-rules.skeleton";

// A gardener's listed rules, most planted first.
export function OwnerRules({ owner }: { owner: string }) {
  const trpc = useTRPC();
  const { data: page } = useQuery(ownerRulesQuery(trpc, owner));
  if (!page) return <OwnerRulesSkeleton />;
  return (
    <>
      <nav aria-label="Breadcrumb" className="flex gap-2 font-mono text-sm text-muted-foreground">
        <PrefetchLink href="/" className="text-muted-foreground">
          rules
        </PrefetchLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-foreground">
          {page.owner}
        </span>
      </nav>
      <h1 className="mt-2.5 flex items-center gap-2.5 font-mono text-4xl font-semibold tracking-tight break-all">
        {page.owner}
        {page.verified ? <VerifiedCheck size={26} /> : null}
      </h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        {page.verified ? "A verified gardener. " : "Not a verified gardener, so lintrules asks twice before planting these. "}
        {page.rules.length} {page.rules.length === 1 ? "rule" : "rules"}, {formatCount(page.installs)} installs, {page.week.toLocaleString("en-US")} this week.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {page.rules.map((r) => (
          <li key={`${r.repo}/${r.name}`}>
            <Card className="h-full gap-1.5 p-4">
              <PrefetchLink href={`/${page.owner}/${r.repo}/${r.name}`} className="font-mono font-semibold break-all">
                {r.name}
              </PrefetchLink>
              <p className="font-mono text-xs text-muted-foreground">
                {page.owner}/{r.repo} · {r.version}
              </p>
              <p className="text-sm">{r.summary}</p>
              <p className="mt-auto text-xs text-muted-foreground">
                <span className="font-extrabold text-foreground">{formatCount(r.installs)}</span> installs, {r.week.toLocaleString("en-US")} this week
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
