import Image from "next/image";
import { Badge } from "~/components/ui/badge";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 pt-8 pb-24">
      <section aria-labelledby="hero-h" className="flex flex-col items-center gap-3.5 py-6 text-center">
        <Image src="/logo.svg" alt="" width={53} height={96} unoptimized priority />
        <h1 id="hero-h" className="font-mono text-5xl font-semibold tracking-tighter sm:text-6xl">
          lintrules<span className="text-primary">.sh</span>
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Shared lint rules that keep agent-written code tidy. Plant one with a single command. Every rule is checked in ESLint and Oxlint before you can install it.
        </p>
        <code className="max-w-full overflow-x-auto rounded-lg bg-secondary px-4 py-2.5 font-mono text-sm sm:text-base">
          <span className="text-muted-foreground">$ </span>npx lintrules add &lt;owner&gt;/&lt;repo&gt;
        </code>
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <span>Runs in</span>
          <Badge variant="outline">ESLint</Badge>
          <Badge variant="outline">Oxlint</Badge>
        </div>
      </section>
    </main>
  );
}
