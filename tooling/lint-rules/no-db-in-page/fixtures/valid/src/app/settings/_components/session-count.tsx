import { db } from "~/server/db";

export async function SessionCount({ userId }: { userId: string }) {
  const count = await db.session.count({ where: { userId } });
  return <span>{count}</span>;
}
