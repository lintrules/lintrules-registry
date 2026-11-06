import { PrismaClient } from "@prisma/client"; // expect

const prisma = new PrismaClient(); // expect

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { db } = await import("~/server/db"); // expect
  const flags = await prisma.featureFlag.findMany();
  const admins = await db.user.count({ where: { role: "ADMIN" } });
  return (
    <div data-flags={flags.length} data-admins={admins}>
      {children}
    </div>
  );
}
