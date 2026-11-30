"use client";

import { Card } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { CopyButton } from "./copy-button";

// "Plant it": the exact CLI command, or a prompt to hand an agent. Without JavaScript the command shows.
export function InstallCommand({ id, verified }: { id: string; verified: boolean }) {
  const command = `npx @lintrules/cli add ${id}`;
  const prompt = `Add the ${id} lint rule to this repo with \`${command}\`, then run the linter and fix what it reports.`;
  const modes = [
    { value: "command", label: "Command", text: command, shown: `$ ${command}` },
    { value: "prompt", label: "Prompt", text: prompt, shown: prompt },
  ];
  return (
    <section aria-labelledby="plant-h">
      <Tabs defaultValue="command">
        <div className="flex items-center justify-between gap-3">
          <h2 id="plant-h" className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Plant it
          </h2>
          <TabsList aria-label="Install as">
            {modes.map((m) => (
              <TabsTrigger key={m.value} value={m.value}>
                {m.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {modes.map((m) => (
          <TabsContent key={m.value} value={m.value}>
            <Card className="flex-row items-start gap-2.5 py-3 pr-2 pl-4 font-mono text-sm">
              <code className="min-w-0 flex-1 py-1.5 break-words whitespace-pre-wrap" data-testid={`install-${m.value}`}>
                {m.shown}
              </code>
              <CopyButton text={m.text} label={`Copy ${m.label.toLowerCase()}`} />
            </Card>
          </TabsContent>
        ))}
      </Tabs>
      {verified ? null : (
        <p className="mt-2 text-sm text-muted-foreground">
          {`${id.split("/")[0]} is not a verified gardener, so lintrules asks you to confirm a second time before it plants. Without a terminal, pass `}
          <code className="font-mono">--yes --allow-unverified</code>.
        </p>
      )}
    </section>
  );
}
