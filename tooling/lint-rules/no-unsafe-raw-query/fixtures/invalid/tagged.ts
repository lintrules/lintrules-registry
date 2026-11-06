import { db } from "~/server/db";

type Row = { id: string; count: bigint };

export const counts = (orgId: string) =>
  db.$queryRaw<Row[]>`SELECT id, count(*) FROM "Project" WHERE "orgId" = ${orgId} GROUP BY id`; // expect

export const bump = (id: string) => db.$executeRaw`UPDATE "Project" SET views = views + 1 WHERE id = ${id}`; // expect
