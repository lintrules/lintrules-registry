import Link from "next/link";
import type * as React from "react";

// Every internal link prefetches its route, so moving around the garden feels instant.
export function PrefetchLink(props: React.ComponentProps<typeof Link>) {
  return <Link prefetch {...props} />;
}
