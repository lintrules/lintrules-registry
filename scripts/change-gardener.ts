import { parseArgs } from "node:util";
import { db } from "../src/server/db";
import { setGardener } from "../src/server/gardeners/set-gardener";
import { syncRule } from "../src/server/search/sync-rule";
import { searchNamespace } from "../src/server/search/turbopuffer";

// The body of verify-gardener.ts and unverify-gardener.ts. It reads DATABASE_URL, the GitHub App and
// Turbopuffer variables from the environment (run it under `doppler run`), resolves --login to its
// numeric id through GitHub, writes the badge on that id, and re-syncs the owner's rules in search.
export const changeGardener = async (verified: boolean) => {
  const command = verified ? "verify-gardener" : "unverify-gardener";
  const { values } = parseArgs({ options: { login: { type: "string" }, note: { type: "string" } }, strict: true });
  if (!values.login || !values.note) {
    console.error(`usage: tsx scripts/${command}.ts --login <github login> --note "<why>"`);
    return 2;
  }
  const saved = await setGardener(db, values.login, { verified, note: values.note });
  if (!saved.ok) {
    await db.$disconnect();
    console.error(`${command}: ${saved.error.message}`);
    return 1;
  }
  const { login, githubId, verifiedAt, changed } = saved.value;
  const ns = searchNamespace();
  const rules = ns ? await db.rule.findMany({ where: { publisher: { login } }, select: { repo: true, name: true } }) : [];
  const synced = ns ? await Promise.all(rules.map((r) => syncRule(db, ns, { owner: login, repo: r.repo, name: r.name }))) : [];
  await db.$disconnect();
  const state = verifiedAt ? `verified since ${verifiedAt.toISOString()}` : "not verified";
  console.log(`${login} (GitHub id ${githubId}) is ${state}; ${changed ? "updated" : "already so, nothing changed"}`);
  console.log(ns ? `search: re-synced ${synced.filter((s) => s.ok).length} of ${rules.length} rules` : "search: not configured, nothing to re-sync");
  return synced.every((s) => s.ok) ? 0 : 1;
};
