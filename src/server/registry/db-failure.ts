import { Prisma } from "@prisma/client";
import { appError } from "../result/app-error";

// Prisma's codes for a database it cannot reach, authenticate to, or that closed the connection.
const UNREACHABLE = new Set(["P1000", "P1001", "P1002", "P1008", "P1011", "P1017", "P2024"]);

export const dbFailure = (what: string, cause: unknown) => {
  const unreachable =
    cause instanceof Prisma.PrismaClientInitializationError ||
    (cause instanceof Prisma.PrismaClientKnownRequestError && UNREACHABLE.has(cause.code));
  return unreachable
    ? appError("Internal", `the registry database is unavailable, so it could not ${what}`, { cause, unavailable: true, fields: { remedy: ["retry in a minute"] } })
    : appError("Internal", `the registry could not ${what}`, { cause });
};
