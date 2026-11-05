import { TRPCError } from "@trpc/server";
import type { AppError } from "./app-error";

const CODES = { NotFound: "NOT_FOUND", ValidationError: "BAD_REQUEST", Internal: "INTERNAL_SERVER_ERROR" } as const;

// The one place a Result's error becomes a thrown tRPC error; the formatter puts appError on the wire.
export const toTRPCError = (e: AppError) => new TRPCError({ code: CODES[e._tag], message: e.message, cause: e });
