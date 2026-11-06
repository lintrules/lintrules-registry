import { z } from "zod";
import { githubGet } from "../indexing/github-get";
import { ok } from "../result/result";

const userSchema = z.object({ id: z.number().int().positive(), login: z.string() });

// The numeric id GitHub gives a login today, or null when no user or org has that login. A login can
// be renamed or re-registered; the id never changes hands.
export const githubUser = async (login: string) => {
  const res = await githubGet(`/users/${encodeURIComponent(login)}`);
  if (!res.ok) return res;
  const user = userSchema.safeParse(res.value.body);
  return ok(res.value.status === 200 && user.success ? { id: BigInt(user.data.id), login: user.data.login.toLowerCase() } : null);
};
