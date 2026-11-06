import { isAbsolute } from "node:path";

const REGISTRY_REF =
  /^([a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38})\/([a-z0-9._-]{1,100})(?:\/([a-z0-9]+(?:-[a-z0-9]+)*))?(?:@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?))?$/;

// "owner/repo" is every rule in a GitHub repo's lint-rules/, "owner/repo/rule[@version]" is one of
// them; anything that looks like a path is a local folder. GitHub names are case-insensitive.
const parseRuleRef = (ref: string) => {
  const m = ref.startsWith(".") ? null : REGISTRY_REF.exec(ref.toLowerCase());
  if (m && m[2] !== "." && m[2] !== ".." && !(m[4] && !m[3]))
    return { kind: "registry" as const, owner: m[1]!, repo: m[2]!, rule: m[3], version: m[4] };
  if (/^[^./\\][^/\\]*\/[^/\\]+(?:\/[^/\\]+)?@/.test(ref)) return null;
  if (ref.startsWith(".") || isAbsolute(ref) || ref.includes("/") || ref.includes("\\")) return { kind: "path" as const, path: ref };
  return null;
};

export { parseRuleRef };
