import { DropdownMenuContent } from "@/components/ui/dropdown-menu";

export function ProjectMenu({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DropdownMenuContent className="w-56 shadow-lg">{children}</DropdownMenuContent>
      <div className="bg-popover rounded-md border p-2 shadow-md">{children}</div>
      <button className="px-3 drop-shadow-sm">Open</button>
    </>
  );
}
