import type { AppError } from "../result/app-error";
import { err, ok, type Result } from "../result/result";
import { blobStore } from "./blob-store";
import { packRuleTar } from "./rule-tar";
import { ruleBlobKey } from "./rule-blob-key";

// Stores a version's files as one deterministic tar; storing the same files again is a no-op.
export const putRuleFiles = async (
  files: readonly { path: string; content: string }[],
): Promise<Result<{ blobKey: string; uploaded: boolean }, AppError>> => {
  const tar = packRuleTar(files);
  if (!tar.ok) return tar;
  const blobKey = ruleBlobKey(tar.value);
  const exists = await blobStore.exists(blobKey);
  if (!exists.ok) return exists;
  if (exists.value) return ok({ blobKey, uploaded: false });
  const written = await blobStore.write(blobKey, tar.value);
  return written.ok ? ok({ blobKey, uploaded: true }) : err(written.error);
};
