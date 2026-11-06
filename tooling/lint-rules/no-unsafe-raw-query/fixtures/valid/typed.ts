import { activeUsers } from "@prisma/client/sql";
import { db } from "~/server/db";

export const listActive = (orgId: string) => db.$queryRawTyped(activeUsers(orgId));
