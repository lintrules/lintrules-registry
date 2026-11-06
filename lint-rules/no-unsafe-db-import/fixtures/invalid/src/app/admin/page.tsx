import { db } from "../../server/db"; // expect

export default async function AdminPage() {
  const count = await db.user.count();
  return <p>{count} users</p>;
}
