import { db } from "~/server/db";

export const signUp = async (email: string) => {
  const user = await db.user.create({ data: { email } }); // expect
  return user.id;
};
