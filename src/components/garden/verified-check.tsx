import Image from "next/image";
import verifiedLeaf from "./illustrations/verified-leaf.svg";

// The leaf a verified gardener's rules carry. Unverified owners get nothing, never a grey leaf.
export function VerifiedCheck({ size = 14 }: { size?: number }) {
  return <Image src={verifiedLeaf} alt="Verified gardener" title="Verified gardener" width={size} height={size} unoptimized className="shrink-0" />;
}
