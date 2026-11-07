import Image from "next/image";
import trowel from "~/components/garden/illustrations/trowel.svg";
import { PrefetchLink } from "~/components/prefetch-link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 px-4 pt-16 pb-24 text-center">
      <Image src={trowel} alt="" width={96} height={96} unoptimized />
      <h1 className="font-mono text-3xl font-semibold tracking-tight">Nothing grows here</h1>
      <p className="text-muted-foreground">We dug around, but no rule or gardener lives at this address. It may have been misspelled, or never planted.</p>
      <PrefetchLink href="/" className="font-bold">
        Back to the garden
      </PrefetchLink>
    </main>
  );
}
