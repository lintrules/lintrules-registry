import type { Metadata } from "next";
import { HydrateClient, prefetch, requireFound, trpc } from "~/trpc/server";
import { ruleActivityQuery } from "./_components/rule-activity.query";
import { RuleDetails } from "./_components/rule-details";
import { ruleDetailsQuery } from "./_components/rule-details.query";

type Params = Promise<{ owner: string; repo: string; rule: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { owner, repo, rule } = await params;
  return { title: `${rule} · ${owner}/${repo} · lintrules.sh` };
}

export default async function RulePage({ params }: { params: Params }) {
  const ruleRef = await params;
  prefetch(ruleActivityQuery(trpc, ruleRef));
  await requireFound(ruleDetailsQuery(trpc, ruleRef));
  return (
    <HydrateClient>
      <main className="mx-auto w-full max-w-5xl px-4 pt-3 pb-24 sm:px-6">
        <RuleDetails ruleRef={ruleRef} />
      </main>
    </HydrateClient>
  );
}
