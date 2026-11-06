import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import type { Project } from "@prisma/client";

type ProjectSummary = Pick<Project, "id" | "name">;

export const projectRouter = createTRPCRouter({
  list: publicProcedure.query(({ ctx }): Promise<ProjectSummary[]> =>
    ctx.db.project.findMany({ select: { id: true, name: true } }),
  ),
});

export type { ProjectSummary }; // expect
export { type Project }; // expect
