import { db } from "~/server/db";

export const listUsers = () => db.user.findMany({ select: { id: true, email: true } });
