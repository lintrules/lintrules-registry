import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function UpgradeCard({ urgent }: { urgent: boolean }) {
  return (
    <Card
      className="rounded-none border-2" // expect
    >
      <CardContent className="flex flex-col gap-4">
        <Button
          size="lg"
          className={cn("w-full", urgent && "bg-destructive text-white")} // expect
        >
          Upgrade
        </Button>
        <Skeleton
          className="h-4 w-24 rounded-full bg-primary/20" // expect
        />
      </CardContent>
    </Card>
  );
}
