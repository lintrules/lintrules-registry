export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-6">
      <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
      <div className="grid gap-6 md:grid-cols-4 data-[state=open]:bg-accent [&>svg]:size-4" />
    </main>
  );
}
