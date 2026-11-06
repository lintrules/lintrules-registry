import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ProjectCard({ hovered }: { hovered: boolean }) {
  return (
    <Card
      className={cn("transition", hovered && "shadow-lg")} // expect
    >
      <CardContent>
        <div
          className="rounded-lg border p-3 shadow-sm" // expect
        />
      </CardContent>
    </Card>
  );
}
