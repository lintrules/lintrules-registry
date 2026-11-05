import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import type { AppError } from "../result/app-error";

const appErrorOf = (cause: unknown): Omit<AppError, "cause"> | null => {
  if (typeof cause !== "object" || cause === null || !("_tag" in cause) || !("message" in cause)) return null;
  const { _tag, message, fields } = cause as AppError;
  return { _tag, message, ...(fields ? { fields } : {}) };
};

const t = initTRPC.create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({ ...shape, data: { ...shape.data, appError: appErrorOf(error.cause) } }),
});

export const createRouter = t.router;
export const publicProcedure = t.procedure;
