import type * as React from "react";
import { cn } from "./utils";

function Skeleton({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="skeleton" aria-hidden="true" className={cn("block rounded-sm bg-secondary motion-safe:animate-pulse", className)} {...props} />;
}

export { Skeleton };
