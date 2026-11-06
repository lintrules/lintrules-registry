import { db } from "~/server/db";

export const move = (from: string, to: string) =>
  db.$transaction([
    db.account.update({ where: { id: from }, data: { balance: { decrement: 1 } }, select: { id: true } }),
    db.account.update({ where: { id: to }, data: { balance: { increment: 1 } }, select: { id: true } }),
  ]);
