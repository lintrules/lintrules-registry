import { cva } from "class-variance-authority";

export const panel = cva("bg-card flex flex-col gap-4 shadow-md", { // expect
  variants: { tone: { muted: "bg-muted" } },
});

export function Panel() {
  return (
    <aside
      className="bg-card p-6 md:shadow-xl" // expect
    />
  );
}
