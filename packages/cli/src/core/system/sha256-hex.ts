import { createHash } from "node:crypto";

const sha256Hex = (parts: readonly string[]): string => {
  const h = createHash("sha256");
  for (const p of parts) h.update(p);
  return h.digest("hex");
};

export { sha256Hex };
