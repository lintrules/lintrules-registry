import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient(); // expect

export const GET = async () => Response.json(await prisma.user.findMany({ select: { id: true } }));
