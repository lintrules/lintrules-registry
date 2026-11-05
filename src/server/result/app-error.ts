type AppErrorTag = "NotFound" | "ValidationError" | "Internal";
type AppError = {
  readonly _tag: AppErrorTag;
  readonly message: string;
  readonly fields?: { readonly remedy?: readonly string[] };
  readonly cause?: unknown;
};

const appError = (tag: AppErrorTag, message: string, rest: Omit<AppError, "_tag" | "message"> = {}): AppError => ({
  _tag: tag,
  message,
  ...rest,
});

export { appError };
export type { AppError };
