import { useMemo, useSyncExternalStore } from "react";

const toTitle = (name: string) => name.trim().toUpperCase();

function memberLabel(count: number) {
  if (count === 1) return "1 member";
  return `${count} members`;
}

const isNamed = (value: string | null): value is string => value !== null;

const onSubscribe = (notify: () => void) => {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
};

export function ProjectHeader({ names, memberCount }: { names: (string | null)[]; memberCount: number }) {
  const width = useSyncExternalStore(onSubscribe, () => window.innerWidth);
  const titles = useMemo(() => names.filter(isNamed).map(toTitle), [names]);
  return (
    <header data-width={width}>
      <h1>{titles.map(toTitle).join(", ")}</h1>
      <span>{memberLabel(memberCount)}</span>
    </header>
  );
}
