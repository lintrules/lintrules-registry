import { cva } from "class-variance-authority";

export const stat = cva("flex items-center aria-[invalid=true]:border-destructive", {
  variants: { size: { sm: "h-8 text-xs", lg: "h-12 text-base" } },
});

const rows = [["a", 1]];
export const first = rows[0];
export const label = "Use [brackets] in prose freely";
