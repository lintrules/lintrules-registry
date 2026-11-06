export function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-4">
      <svg // expect
        viewBox="0 0 240 160"
        className="w-60"
        aria-hidden
      >
        <path d="M12 140c40-60 80-90 120-90s80 30 96 90" className="stroke-primary" fill="none" />
        <g>
          <path d="M60 120h120" className="stroke-muted-foreground" />
        </g>
      </svg>
      <p className="text-muted-foreground">Nothing here yet.</p>
    </div>
  );
}
