import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function UpgradeCard({ urgent }: { urgent: boolean }) {
  return (
    <Card className="mt-6 w-full max-w-md">
      <CardContent className="flex flex-col gap-4 text-sm">
        <Button size="lg" variant={urgent ? "destructive" : "default"} className="w-full">
          Upgrade
        </Button>
        <Skeleton className="size-10 rounded-full" />
      </CardContent>
    </Card>
  );
}
