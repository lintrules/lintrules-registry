import { initTRPC } from "@trpc/server";
import { db } from "~/server/db";

export const createTRPCContext = async (opts: { headers: Headers }) => ({ db, ...opts });

const t = initTRPC.context<typeof createTRPCContext>().create();
export const publicProcedure = t.procedure;
