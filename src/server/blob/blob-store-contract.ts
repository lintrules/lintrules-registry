import type { AppError } from "../result/app-error";
import type { Result } from "../result/result";

export type BlobStore = {
  readonly exists: (key: string) => Promise<Result<boolean, AppError>>;
  readonly write: (key: string, bytes: Uint8Array) => Promise<Result<void, AppError>>;
  readonly read: (key: string) => Promise<Result<Uint8Array | null, AppError>>;
};
