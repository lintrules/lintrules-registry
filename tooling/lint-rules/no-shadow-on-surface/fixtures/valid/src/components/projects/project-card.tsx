import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ProjectCard({ selected }: { selected: boolean }) {
  return (
    <Card className={cn("transition shadow-none", selected && "border-primary")}>
      <CardContent>
        <div className="rounded-lg border bg-muted p-3" />
      </CardContent>
    </Card>
  );
}
