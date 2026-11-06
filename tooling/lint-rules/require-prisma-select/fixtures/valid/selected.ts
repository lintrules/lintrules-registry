import { db } from "~/server/db";

export const rename = (id: string, name: string) =>
  db.project.update({ where: { id }, data: { name }, select: { id: true, name: true } });

export const touch = (userId: string) =>
  db.session.upsert({
    where: { userId },
    create: { userId },
    update: { lastSeenAt: new Date() },
    select: { id: true },
  });
