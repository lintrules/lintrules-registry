import Image from "next/image";
import seedling from "@/components/garden/illustrations/seedling.svg";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Image src={seedling} alt="" className="w-60" />
      <p className="text-muted-foreground">Nothing here yet.</p>
    </div>
  );
}
