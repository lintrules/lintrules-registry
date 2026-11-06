import { z } from "zod";
import { db } from "~/server/db"; // expect
import { publicProcedure } from "../trpc";

export const list = publicProcedure
  .input(z.object({ orgId: z.string() }))
  .query(({ input }) => db.project.findMany({ where: { orgId: input.orgId }, select: { id: true } }));
