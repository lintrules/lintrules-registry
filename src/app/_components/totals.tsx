"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import flowerBed from "~/components/garden/illustrations/flower-bed.svg";
import verifiedLeaf from "~/components/garden/illustrations/verified-leaf.svg";
import wateringCan from "~/components/garden/illustrations/watering-can.svg";
import { Card } from "~/components/ui/card";
import { useTRPC } from "~/trpc/react";
import { totalsQuery } from "./totals.query";
import { TotalsSkeleton } from "./totals.skeleton";

// The garden's three counts, each read from its own table.
export function Totals() {
  const trpc = useTRPC();
  const { data: totals } = useQuery(totalsQuery(trpc));
  if (!totals) return <TotalsSkeleton />;
  const cards = [
    { art: wateringCan, value: totals.plantedThisWeek, label: totals.plantedThisWeek === 1 ? "rule planted this week" : "rules planted this week" },
    { art: flowerBed, value: totals.rules, label: totals.rules === 1 ? "rule in the garden" : "rules in the garden" },
    { art: verifiedLeaf, value: totals.verifiedGardeners, label: totals.verifiedGardeners === 1 ? "verified gardener" : "verified gardeners" },
  ];
  return (
    <section aria-label="Garden totals" className="grid gap-3 sm:grid-cols-3">
      {cards.map((c) => (
        <Card key={c.label} className="flex-row items-center gap-3.5 p-4">
          <Image src={c.art} alt="" width={44} height={44} unoptimized />
          <div>
            <p className="text-2xl leading-tight font-extrabold tabular-nums">{c.value.toLocaleString("en-US")}</p>
            <p className="text-sm text-muted-foreground">{c.label}</p>
          </div>
        </Card>
      ))}
    </section>
  );
}
