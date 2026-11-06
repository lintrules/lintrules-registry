import { PrismaClient } from "@prisma/client";
import { env } from "../env";

// One client per process: Next dev reloads modules, so it is kept on globalThis between reloads.
const globalForPrisma = globalThis as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: env.DATABASE_URL, log: ["error"] });

globalForPrisma.prisma = db;
