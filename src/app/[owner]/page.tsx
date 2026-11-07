import type { Metadata } from "next";
import { HydrateClient, requireFound, trpc } from "~/trpc/server";
import { OwnerRules } from "./_components/owner-rules";
import { ownerRulesQuery } from "./_components/owner-rules.query";

type Params = Promise<{ owner: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: `${(await params).owner} · lintrules.sh` };
}

export default async function OwnerPage({ params }: { params: Params }) {
  const { owner } = await params;
  await requireFound(ownerRulesQuery(trpc, owner));
  return (
    <HydrateClient>
      <main className="mx-auto w-full max-w-5xl px-4 pt-3 pb-24 sm:px-6">
        <OwnerRules owner={owner} />
      </main>
    </HydrateClient>
  );
}
