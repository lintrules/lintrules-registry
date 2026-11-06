import { createHash } from "node:crypto";

// The CLI computes the same hash over what it writes, so a mismatch means the files changed in transit.
export const ruleHash = (files: readonly { path: string; content: string }[]) => {
  const h = createHash("sha256");
  for (const f of [...files].sort((a, b) => (a.path < b.path ? -1 : 1))) h.update(`${f.path}\0${f.content}\0`);
  return `sha256-${h.digest("hex")}`;
};
