import { parseArgs } from "node:util";
import { db } from "../src/server/db";
import { setGardener } from "../src/server/gardeners/set-gardener";

// The body of verify-gardener.ts and unverify-gardener.ts. It reads DATABASE_URL and the GitHub App
// variables from the environment (run it under `doppler run`), resolves --login to its numeric id
// through GitHub, and writes the badge on that id. Safe to rerun.
export const changeGardener = async (verified: boolean) => {
  const command = verified ? "verify-gardener" : "unverify-gardener";
  const { values } = parseArgs({ options: { login: { type: "string" }, note: { type: "string" } }, strict: true });
  if (!values.login || !values.note) {
    console.error(`usage: tsx scripts/${command}.ts --login <github login> --note "<why>"`);
    return 2;
  }
  const saved = await setGardener(db, values.login, { verified, note: values.note });
  await db.$disconnect();
  if (!saved.ok) {
    console.error(`${command}: ${saved.error.message}`);
    return 1;
  }
  const { login, githubId, verifiedAt, changed } = saved.value;
  const state = verifiedAt ? `verified since ${verifiedAt.toISOString()}` : "not verified";
  console.log(`${login} (GitHub id ${githubId}) is ${state}; ${changed ? "updated" : "already so, nothing changed"}`);
  return 0;
};
