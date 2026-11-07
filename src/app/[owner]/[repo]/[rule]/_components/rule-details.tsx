"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { ChecksPanel } from "~/components/garden/checks-panel";
import { FixtureDiff } from "~/components/garden/fixture-diff";
import { formatCount } from "~/components/garden/format-count";
import wateringCan from "~/components/garden/illustrations/watering-can.svg";
import { InstallCommand } from "~/components/garden/install-command";
import { RuleReach } from "~/components/garden/rule-reach";
import { VerifiedCheck } from "~/components/garden/verified-check";
import { PrefetchLink } from "~/components/prefetch-link";
import { useTRPC } from "~/trpc/react";
import { RuleActivity } from "./rule-activity";
import { ruleDetailsQuery } from "./rule-details.query";
import { RuleDetailsSkeleton } from "./rule-details.skeleton";

type Ref = { owner: string; repo: string; rule: string };

const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const AUTOFIX = { fix: "Yes, fixes on save", suggestion: "Suggests a fix", none: "No" } as const;
const sectionTitle = "mb-2.5 font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase";

// The rule page's content; its activity loads on its own, between the fixtures and About.
export function RuleDetails({ ruleRef }: { ruleRef: Ref }) {
  const trpc = useTRPC();
  const { data: r } = useQuery(ruleDetailsQuery(trpc, ruleRef));
  if (!r) return <RuleDetailsSkeleton />;
  const id = `${r.owner}/${r.repo}/${r.rule}`;
  const { example } = r.fixtures;
  return (
    <>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-sm text-muted-foreground">
        <PrefetchLink href="/" className="text-muted-foreground">
          rules
        </PrefetchLink>
        <span aria-hidden="true">/</span>
        <PrefetchLink href={`/${r.owner}`} className="inline-flex items-center gap-1 text-muted-foreground">
          {r.owner}
          {r.verified ? <VerifiedCheck /> : null}
        </PrefetchLink>
        <span aria-hidden="true">/</span>
        <span>{r.repo}</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page" className="text-foreground">
          {r.rule}
        </span>
      </nav>
      <h1 className="mt-2.5 mb-1 font-mono text-4xl leading-tight font-semibold tracking-tight break-words">{r.rule}</h1>
      <p className="mb-6 text-lg text-muted-foreground">{r.summary}</p>
      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-1 basis-xl flex-col gap-7">
          <InstallCommand id={id} verified={r.verified} />
          <section aria-labelledby="weeds-h">
            <h2 id="weeds-h" className={sectionTitle}>
              Weeds it pulls
            </h2>
            {example ? (
              <FixtureDiff path={example.path} weeds={example.weeds} before={example.before} after={example.after} />
            ) : (
              <p className="text-muted-foreground">This version ships no invalid fixtures to show.</p>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              From the rule&apos;s own fixtures, {r.fixtures.invalid} invalid and {r.fixtures.valid} valid.
            </p>
          </section>
          <RuleActivity ruleRef={ruleRef} />
          <section aria-labelledby="about-h">
            <h2 id="about-h" className={sectionTitle}>
              About
            </h2>
            <p>{r.guards}</p>
            <p className="mt-2.5 text-sm text-muted-foreground">
              Lints {r.languages.join(", ")}
              {r.tags.length ? `. Tagged ${r.tags.join(", ")}` : ""}.
            </p>
          </section>
          <section aria-labelledby="versions-h">
            <h2 id="versions-h" className={sectionTitle}>
              Versions
            </h2>
            <ul className="flex flex-col gap-1.5 text-sm">
              {r.versions.map((v) => (
                <li key={v.version} className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-mono font-semibold">{v.version}</span>
                  <span className="text-muted-foreground">{longDate.format(Date.parse(v.publishedAt))}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{v.hash.slice(0, 19)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside aria-label="Rule facts" className="flex min-w-0 flex-1 basis-64 flex-col gap-4">
          <div className="flex items-center gap-3">
            <Image src={wateringCan} alt="" width={34} height={34} unoptimized />
            <dl>
              <dt className="text-xs font-bold text-muted-foreground">Installs</dt>
              <dd className="text-2xl font-extrabold tabular-nums">{formatCount(r.installs)}</dd>
              <dd className="text-xs text-muted-foreground">{r.week.toLocaleString("en-US")} this week</dd>
            </dl>
          </div>
          <dl className="grid grid-cols-3 gap-x-3.5 gap-y-2 border-t border-border pt-3.5 text-sm">
            <dt className="text-muted-foreground">Gardener</dt>
            <dd className="col-span-2 flex items-center gap-1.5">
              <PrefetchLink href={`/${r.owner}`} className="font-mono">
                {r.owner}
              </PrefetchLink>
              {r.verified ? (
                <>
                  <VerifiedCheck />
                  <span className="text-xs text-muted-foreground">verified</span>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">not verified</span>
              )}
            </dd>
            <dt className="text-muted-foreground">Repository</dt>
            <dd className="col-span-2 min-w-0 truncate">
              <a href={`https://github.com/${r.owner}/${r.repo}`} className="font-mono">
                {r.owner}/{r.repo}
              </a>
            </dd>
            <dt className="text-muted-foreground">Version</dt>
            <dd className="col-span-2 font-mono">{r.version}</dd>
            <dt className="text-muted-foreground">Autofix</dt>
            <dd className="col-span-2">{AUTOFIX[r.fixKind]}</dd>
            <dt className="text-muted-foreground">Linters</dt>
            <dd className="col-span-2">{r.linters.map((l) => (l === "eslint" ? "ESLint" : l === "oxlint" ? "Oxlint" : l)).join(", ")}</dd>
            <dt className="text-muted-foreground">Libraries</dt>
            <dd className="col-span-2">{r.libraries.length ? r.libraries.join(", ") : "None"}</dd>
            <dt className="text-muted-foreground">First seen</dt>
            <dd className="col-span-2">{longDate.format(Date.parse(r.firstSeen))}</dd>
          </dl>
          <ChecksPanel checks={r.checks} />
          <RuleReach runsCheck={r.runsCheck} helperNames={r.helpers} />
        </aside>
      </div>
    </>
  );
}
