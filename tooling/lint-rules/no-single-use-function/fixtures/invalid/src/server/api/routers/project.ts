import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const projectRouter = createTRPCRouter({
  archive: protectedProcedure.input(z.object({ id: z.string() })).mutation(({ ctx, input }) => {
    const archivedAt = function now() { // expect
      return new Date();
    };
    return ctx.db.project.update({ where: { id: input.id }, data: { archivedAt: archivedAt() } });
  }),
});
