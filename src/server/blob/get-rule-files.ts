import type { AppError } from "../result/app-error";
import { ok, type Result } from "../result/result";
import { blobStore } from "./blob-store";
import { ruleBlobKey } from "./rule-blob-key";
import { unpackRuleTar } from "./rule-tar";

// A version's files, or null when the stored bytes are gone or no longer hash to their key.
export const getRuleFiles = async (blobKey: string): Promise<Result<readonly { path: string; content: string }[] | null, AppError>> => {
  const read = await blobStore.read(blobKey);
  if (!read.ok) return read;
  if (read.value === null || ruleBlobKey(read.value) !== blobKey) return ok(null);
  return unpackRuleTar(read.value);
};
