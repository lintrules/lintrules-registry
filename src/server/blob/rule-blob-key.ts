import { createHash } from "node:crypto";

// One tar per version, named by the sha256 of its bytes.
export const ruleBlobKey = (tar: Uint8Array) => `rules/${createHash("sha256").update(tar).digest("hex")}.tar`;
