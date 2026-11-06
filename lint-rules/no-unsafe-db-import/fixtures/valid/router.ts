import { z } from "zod";
import type { db } from "~/server/db";
import { publicProcedure } from "~/server/api/trpc";
import { dbConfig } from "./db-config";

export type Db = typeof db;

export const byId = publicProcedure
  .input(z.object({ id: z.string() }))
  .query(({ ctx, input }) => ctx.db.project.findUnique({ where: { id: input.id }, select: { id: true } }));

export const poolSize = dbConfig.poolSize;
