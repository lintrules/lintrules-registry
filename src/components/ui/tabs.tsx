"use client";

import { createContext, useContext, useId, useState } from "react";
import type * as React from "react";
import { cn } from "./utils";

// The WAI-ARIA tabs pattern without a dependency: Radix Tabs suspends during server rendering, which
// left its panel out of the first HTML and hid it from readers without JavaScript.
const TabsContext = createContext<{ value: string; select: (value: string) => void; base: string } | null>(null);

const useTabs = () => {
  const tabs = useContext(TabsContext);
  if (!tabs) return { value: "", select: () => undefined, base: "" };
  return tabs;
};

function Tabs({ defaultValue, className, children, ...props }: React.ComponentProps<"div"> & { defaultValue: string }) {
  const [value, select] = useState(defaultValue);
  const base = useId();
  return (
    <TabsContext value={{ value, select, base }}>
      <div data-slot="tabs" className={cn("flex flex-col gap-2", className)} {...props}>
        {children}
      </div>
    </TabsContext>
  );
}

function TabsList({ className, ...props }: React.ComponentProps<"div">) {
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const tabs = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const at = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = tabs[(at + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    next?.focus();
    next?.click();
  };
  return <div role="tablist" data-slot="tabs-list" onKeyDown={onKeyDown} className={cn("inline-flex w-fit items-center gap-1 rounded-lg bg-secondary p-1", className)} {...props} />;
}

function TabsTrigger({ value, className, ...props }: React.ComponentProps<"button"> & { value: string }) {
  const tabs = useTabs();
  const selected = tabs.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={`${tabs.base}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${tabs.base}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      data-state={selected ? "active" : "inactive"}
      data-slot="tabs-trigger"
      onClick={() => tabs.select(value)}
      className={cn(
        "inline-flex h-7 items-center rounded-md px-2.5 text-xs font-bold text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=active]:bg-card data-[state=active]:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ value, className, ...props }: React.ComponentProps<"div"> & { value: string }) {
  const tabs = useTabs();
  return (
    <div
      role="tabpanel"
      id={`${tabs.base}-panel-${value}`}
      aria-labelledby={`${tabs.base}-tab-${value}`}
      hidden={tabs.value !== value}
      data-slot="tabs-content"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
