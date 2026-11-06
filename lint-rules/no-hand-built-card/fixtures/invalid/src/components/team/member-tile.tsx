import { cn } from "@/lib/utils";

export function MemberTile({ name, selected }: { name: string; selected: boolean }) {
  return (
    <div
      className={cn("flex flex-col gap-2 rounded-xl border p-4", selected && "border-primary")} // expect
    >
      <h3 className="font-medium">{name}</h3>
    </div>
  );
}

export function EmptyTeam() {
  return (
    <section
      className="bg-card rounded-lg border px-6 py-8 text-center" // expect
    >
      No members yet.
    </section>
  );
}
