"use client";

import { useQuery } from "@tanstack/react-query";
import { ActivityGrid } from "~/components/garden/activity-grid";
import { formatCount } from "~/components/garden/format-count";
import { GrowthChart } from "~/components/garden/growth-chart";
import { Card } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useTRPC } from "~/trpc/react";
import { ruleActivityQuery } from "./rule-activity.query";
import { RuleActivitySkeleton } from "./rule-activity.skeleton";

type Ref = { owner: string; repo: string; rule: string };

// Plants per day as a grid, or all plants so far as a line. Both read InstallDay.
export function RuleActivity({ ruleRef }: { ruleRef: Ref }) {
  const trpc = useTRPC();
  const { data: activity } = useQuery(ruleActivityQuery(trpc, ruleRef));
  if (!activity) return <RuleActivitySkeleton />;
  const lastWeek = activity.counts.slice(-7).reduce((a, b) => a + b, 0);
  const inWindow = activity.counts.reduce((a, b) => a + b, 0);
  const weeks = Math.round(activity.counts.length / 7);
  return (
    <section aria-labelledby="activity-h">
      <Tabs defaultValue="daily">
        <div className="flex items-center justify-between gap-3">
          <h2 id="activity-h" className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Activity
          </h2>
          <TabsList aria-label="Activity view">
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="growth">Growth</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="daily">
          <Card className="gap-2.5 p-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-extrabold text-foreground">{lastWeek.toLocaleString("en-US")}</span> {lastWeek === 1 ? "install" : "installs"} in the last 7 days
            </p>
            <ActivityGrid start={activity.start} counts={activity.counts} />
          </Card>
        </TabsContent>
        <TabsContent value="growth">
          <Card className="gap-2.5 p-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-extrabold text-foreground">{formatCount(inWindow)}</span> {inWindow === 1 ? "install" : "installs"} in {weeks} weeks
            </p>
            <GrowthChart start={activity.start} counts={activity.counts} before={activity.before} />
          </Card>
        </TabsContent>
      </Tabs>
    </section>
  );
}
