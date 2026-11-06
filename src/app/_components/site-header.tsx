import Image from "next/image";
import { PrefetchLink } from "~/components/prefetch-link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center gap-4 px-6 py-3.5">
      <PrefetchLink href="/" className="flex items-center gap-2 text-foreground no-underline">
        <Image src="/logo.svg" alt="" width={17} height={30} unoptimized priority />
        <span className="font-mono text-lg font-semibold tracking-tight">
          lintrules<span className="text-primary">.sh</span>
        </span>
      </PrefetchLink>
      <nav aria-label="Main" className="ml-auto flex items-center gap-4 text-sm font-bold">
        <a href="https://github.com/lintrules" className="text-muted-foreground no-underline hover:text-foreground">
          GitHub
        </a>
        <ThemeToggle />
      </nav>
    </header>
  );
}
