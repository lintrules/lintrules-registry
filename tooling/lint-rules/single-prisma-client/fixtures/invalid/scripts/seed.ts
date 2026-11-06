import { PrismaClient } from "@prisma/client";

export const seed = async () => {
  const client = new PrismaClient; // expect
  await client.user.create({ data: { email: "a@example.com" }, select: { id: true } });
};
