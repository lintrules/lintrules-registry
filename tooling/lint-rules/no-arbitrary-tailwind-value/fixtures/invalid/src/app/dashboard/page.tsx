export default function DashboardPage() {
  return (
    <main
      className="mx-auto w-[1137px] px-6" // expect
    >
      <h1
        className="text-[22px] font-semibold text-[#111]" // expect
      >
        Dashboard
      </h1>
      <div
        className="grid md:grid-cols-[240px_1fr] gap-6" // expect
      />
    </main>
  );
}
