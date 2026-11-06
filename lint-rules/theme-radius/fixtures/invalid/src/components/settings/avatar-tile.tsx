import { cn } from "@/lib/utils";

export function AvatarTile({ src, active }: { src: string; active: boolean }) {
  return (
    <div
      className={cn("overflow-hidden rounded-[7px]", active && "ring-2 ring-ring")} // expect
    >
      <img
        src={src}
        alt=""
        className="size-10 rounded" // expect
      />
      <span
        className="block md:rounded-t-[12px]" // expect
      />
    </div>
  );
}
