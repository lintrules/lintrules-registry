import { isAbsolute } from "node:path";

const REGISTRY_REF = /^([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?))?$/;

// "owner/name[@version]" is a registry rule; anything that looks like a path is a local folder.
const parseRuleRef = (ref: string) => {
  const m = REGISTRY_REF.exec(ref);
  if (m && !ref.startsWith(".")) return { kind: "registry" as const, owner: m[1]!, name: m[2]!, version: m[3] };
  if (/^[^./\\][^/\\]*\/[^/\\]+@/.test(ref)) return null;
  if (ref.startsWith(".") || isAbsolute(ref) || ref.includes("/") || ref.includes("\\")) return { kind: "path" as const, path: ref };
  return null;
};

export { parseRuleRef };
