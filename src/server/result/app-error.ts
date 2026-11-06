type AppErrorTag = "NotFound" | "ValidationError" | "Internal";
type AppError = {
  readonly _tag: AppErrorTag;
  readonly message: string;
  readonly fields?: { readonly remedy?: readonly string[] };
  // A dependency (the database, the blob store) is down: the request may succeed if retried, so it is a 503.
  readonly unavailable?: true;
  readonly cause?: unknown;
};

const appError = (tag: AppErrorTag, message: string, rest: Omit<AppError, "_tag" | "message"> = {}): AppError => ({
  _tag: tag,
  message,
  ...rest,
});

export { appError };
export type { AppError };
