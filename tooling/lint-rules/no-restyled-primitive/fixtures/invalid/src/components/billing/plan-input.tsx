import { Badge as PlanBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export function PlanInput() {
  return (
    <label className="flex items-center gap-2">
      <PlanBadge
        variant="secondary"
        className="hover:bg-secondary/80 ml-2" // expect
      />
      <Input
        placeholder="Seats"
        className="w-24 rounded-xl border-primary" // expect
      />
    </label>
  );
}
