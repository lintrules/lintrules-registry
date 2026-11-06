import { cn } from "@/lib/utils";

export function PlanBadge({ pro }: { pro: boolean }) {
  return (
    <span
      className={cn(
        "rounded-md px-2 text-xs",
        pro ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        "hover:bg-accent/80 focus-visible:ring-ring",
      )}
    >
      {pro ? "Pro" : "Free"}
    </span>
  );
}
