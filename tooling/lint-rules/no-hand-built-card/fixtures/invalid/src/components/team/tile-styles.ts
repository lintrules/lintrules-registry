import { cva } from "class-variance-authority";

export const tile = cva("bg-card text-card-foreground rounded-xl border shadow-none", { // expect
  variants: { size: { sm: "gap-2", lg: "gap-6" } },
});
