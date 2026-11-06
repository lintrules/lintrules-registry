import { db } from "~/server/db";

export const search = (term: string) =>
  db.$queryRawUnsafe(`SELECT id FROM "User" WHERE name LIKE '%${term}%'`); // expect

export const wipe = (table: string) => db.$executeRawUnsafe(`TRUNCATE "${table}"`); // expect
