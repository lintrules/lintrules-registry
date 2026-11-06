import { cn } from "@/lib/utils";

export function AvatarTile({ src, active }: { src: string; active: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-lg", active && "ring-2 ring-ring")}>
      <img src={src} alt="" className="size-10 rounded-full" />
      <span className="block md:rounded-t-xl hover:!rounded-none" />
    </div>
  );
}
