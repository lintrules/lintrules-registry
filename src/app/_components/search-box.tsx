"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Input } from "~/components/ui/input";

const urlFor = (q: string, sort: string) => {
  const params = new URLSearchParams({ ...(q.trim() ? { q: q.trim() } : {}), ...(sort === "all" ? {} : { sort }) });
  return params.size ? `/?${params}` : "/";
};

// A plain GET form, so search works before JavaScript loads. Once it has, results follow the typing
// and "/" jumps to the box.
export function SearchBox({ q, sort }: { q: string; sort: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]");
      if (e.key !== "/" || typing || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const go = (value: string) => {
    clearTimeout(timer.current);
    router.replace(urlFor(value, sort), { scroll: false });
  };
  return (
    <form
      role="search"
      action="/"
      method="get"
      className="relative"
      onSubmit={(e) => {
        e.preventDefault();
        go(input.current?.value ?? "");
      }}
    >
      <label htmlFor="rule-search" className="sr-only">
        Search rules
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={input}
        id="rule-search"
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Search rules, libraries, owners"
        autoComplete="off"
        className="pr-10 pl-9"
        onChange={(e) => {
          const value = e.currentTarget.value;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(value), 200);
        }}
      />
      {sort === "all" ? null : <Input type="hidden" name="sort" value={sort} />}
      <kbd aria-hidden="true" className="absolute top-1/2 right-3 -translate-y-1/2 rounded-sm border border-border px-1.5 font-mono text-xs text-muted-foreground">
        /
      </kbd>
    </form>
  );
}
