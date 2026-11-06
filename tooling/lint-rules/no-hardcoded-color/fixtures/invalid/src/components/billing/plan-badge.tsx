import { cn } from "@/lib/utils";

export function PlanBadge({ pro }: { pro: boolean }) {
  return (
    <span
      className={cn(
        "rounded-md px-2 text-xs",
        pro ? "bg-pink-500 text-white" : "bg-muted text-muted-foreground", // expect
      )}
    >
      {pro ? "Pro" : "Free"}
    </span>
  );
}

export function Dot() {
  return <span className="size-2 rounded-full hover:bg-emerald-400" />; // expect
}
