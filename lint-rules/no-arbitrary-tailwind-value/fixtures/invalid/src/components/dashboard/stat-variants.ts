import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const stat = cva("flex items-center", {
  variants: {
    size: {
      sm: "h-[30px] text-xs", // expect
      lg: "h-12 text-base",
    },
  },
});

export const glow = (on: boolean) => cn("relative", on && "[mask-type:luminance]"); // expect
