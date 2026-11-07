import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import { db } from "../db";
import type { AppError } from "../result/app-error";

const appErrorOf = (cause: unknown): Omit<AppError, "cause" | "unavailable"> | null => {
  if (typeof cause !== "object" || cause === null || !("_tag" in cause) || !("message" in cause)) return null;
  const { _tag, message, fields } = cause as AppError;
  return { _tag, message, ...(fields ? { fields } : {}) };
};

export const createTRPCContext = () => ({});

const t = initTRPC.create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({ ...shape, data: { ...shape.data, appError: appErrorOf(error.cause) } }),
});

export const createRouter = t.router;
// Procedures get ctx.db from this middleware, not the root context: a typed root context reorders
// the error shape's fields in the generated contract, which must stay byte for byte the same.
export const publicProcedure = t.procedure.use(({ next }) => next({ ctx: { db } }));

// The site's pages read through their own instance with no transformer: every output is plain JSON,
// so the browser never loads superjson.
const web = initTRPC.create();

export const createWebRouter = web.router;
export const webProcedure = web.procedure.use(({ next }) => next({ ctx: { db } }));
