import { TRPCError } from "@trpc/server";
import type { AppError } from "./app-error";
import type { Result } from "./result";

const CODES = { NotFound: "NOT_FOUND", ValidationError: "BAD_REQUEST", Internal: "INTERNAL_SERVER_ERROR" } as const;

// The one place a Result's error becomes a thrown tRPC error; the formatter puts appError on the wire.
export const orTRPCError = <T>(result: Result<T, AppError>): T => {
  if (!result.ok) throw new TRPCError({ code: result.error.unavailable ? "SERVICE_UNAVAILABLE" : CODES[result.error._tag], message: result.error.message, cause: result.error });
  return result.value;
};
