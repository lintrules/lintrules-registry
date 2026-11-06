import { appError } from "../result/app-error";

// Turbopuffer refused or did not answer. Postgres stays the source of truth, so this is retryable.
export const searchFailure = (what: string, cause: unknown) =>
  appError("Internal", `the search index could not ${what}`, { cause, unavailable: true, fields: { remedy: ["retry in a minute"] } });
