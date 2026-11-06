import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const slugOf = (name: string) => name.toLowerCase().replace(/\s+/g, "-");

const ownerFilter = (userId: string) => ({ ownerId: userId, archivedAt: null });

export const projectRouter = createTRPCRouter({
  list: protectedProcedure.query(({ ctx }) => ctx.db.project.findMany({ where: ownerFilter(ctx.session.user.id) })),
  mine: protectedProcedure.query(({ ctx }) => ctx.db.project.count({ where: ownerFilter(ctx.session.user.id) })),
  create: protectedProcedure.input(z.object({ name: z.string() })).mutation(({ ctx, input }) =>
    ctx.db.project.create({ data: { name: input.name, slug: slugOf(input.name) } }),
  ),
});
