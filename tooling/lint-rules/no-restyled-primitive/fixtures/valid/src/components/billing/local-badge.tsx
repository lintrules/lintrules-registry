function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={className}>{children}</span>;
}

export function LocalBadge() {
  return (
    <div className="rounded-lg border bg-muted p-4">
      <Pill className="rounded-full bg-accent text-accent-foreground">Beta</Pill>
    </div>
  );
}
