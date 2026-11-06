import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function MemberTile({ name, selected }: { name: string; selected: boolean }) {
  return (
    <Card className={cn(selected && "border-primary")}>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2" />
    </Card>
  );
}
