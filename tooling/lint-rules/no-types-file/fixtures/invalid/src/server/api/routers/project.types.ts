import type { RouterOutputs } from "~/trpc/react"; // expect

export type ProjectRow = RouterOutputs["project"]["list"][number];
