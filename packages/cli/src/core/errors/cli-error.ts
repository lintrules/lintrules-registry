import { field } from "../json/json-field.js";

type CliErrorTag = "Usage" | "Network" | "Upstream" | "Contract" | "Fs" | "Integrity" | "Test" | "Internal";
type CliErrorCode = `${string}.${string}`;
type CliError = {
  readonly _tag: CliErrorTag;
  readonly code: CliErrorCode;
  readonly what: string;
  readonly why?: string;
  readonly remedy: string;
  readonly path?: string;
  readonly httpStatus?: number;
  readonly cause?: unknown;
};

const cliErr = (tag: CliErrorTag, fields: Omit<CliError, "_tag">): CliError => ({ _tag: tag, ...fields });

const errnoOf = (e: unknown): string | undefined => {
  const code = field(e, "code");
  return typeof code === "string" ? code : undefined;
};

const causeOf = (e: unknown): string => {
  if (typeof e === "string" && e.length > 0) return e;
  if (e instanceof Error) {
    const code = errnoOf(e);
    return code ? `${code}: ${e.message}` : e.message;
  }
  return "unknown error";
};

const isCliError = (e: unknown): e is CliError =>
  typeof field(e, "_tag") === "string" && typeof field(e, "code") === "string" && typeof field(e, "remedy") === "string";

// A wrapped CliError explains itself through its own why, not as an opaque cause.
const whyOf = (e: CliError): string | undefined =>
  e.why ?? (e.cause === undefined ? undefined : isCliError(e.cause) ? whyOf(e.cause) : causeOf(e.cause));

const exitCodeFor = (e: CliError): number => (e._tag === "Usage" ? 2 : 1);

export { cliErr, causeOf, errnoOf, whyOf, exitCodeFor, isCliError };
export type { CliError, CliErrorTag, CliErrorCode };
