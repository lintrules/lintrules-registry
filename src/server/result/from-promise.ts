import { err, ok, type Result } from "./result";

// Turns a rejecting promise from a library (Prisma, fs, Vercel Blob) into a Result without try.
export const fromPromise = <T>(promise: Promise<T>): Promise<Result<T, unknown>> =>
  promise.then(
    (value) => ok(value),
    (e: unknown) => err(e),
  );
