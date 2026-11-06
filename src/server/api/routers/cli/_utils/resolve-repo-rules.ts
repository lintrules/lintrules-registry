import type { PrismaClient } from "@prisma/client";
import { indexedResults } from "../../../../indexing/index-commit";
import { headCommit, publicRepo } from "../../../../indexing/public-repo";
import { dbFailure } from "../../../../registry/db-failure";
import { appError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";
import { readPublishedRule } from "./read-published-rule";

type Input = { owner: string; repo: string; rule?: string | undefined; version?: string | undefined; sha?: string | undefined };

const listedVersions = async (db: PrismaClient, owner: string, repo: string, name: string) => {
  const rows = await fromPromise(
    db.ruleVersion.findMany({ where: { status: "valid", rule: { name, repo, publisher: { login: owner } } }, select: { version: true }, orderBy: { createdAt: "asc" }, take: 50 }),
  );
  return rows.ok ? rows.value.map((r) => r.version) : [];
};

// A pinned version that is already listed is served from the database alone. Anything else is
// answered for one commit, the default branch's head unless the caller names one: the rules that
// passed there, the ones that were rejected, or `indexed: false` when the commit is new.
export const resolveRepoRules = async (db: PrismaClient, input: Input) => {
  const { owner, repo, rule, version } = input;
  if (version && !rule) return err(appError("ValidationError", "a version needs a rule: owner/repo/rule@1.2.0"));
  if (rule && version && !input.sha) {
    const pinned = await readPublishedRule(db, { owner, repo, name: rule, version });
    if (!pinned.ok) return pinned;
    if (pinned.value) return ok({ owner, repo, sha: "", indexed: true, rules: [pinned.value], rejected: [] });
  }
  const sha = input.sha ? ok(input.sha) : await headCommit(owner, repo);
  if (!sha.ok) return sha;
  const short = `${owner}/${repo}@${sha.value.slice(0, 7)}`;
  const results = await indexedResults(db, owner, repo, sha.value);
  if (!results.ok) return results;
  if (!results.value) {
    // Visibility is checked only for a commit about to be indexed, which keeps a listed rule to one GitHub call.
    const visible = await publicRepo(owner, repo);
    if (!visible.ok) return visible;
    return ok({ owner, repo, sha: sha.value, indexed: false, rules: [], rejected: [] });
  }
  const picked = rule ? results.value.filter((r) => r.rule === rule) : results.value;
  if (rule && picked.length === 0) {
    const there = results.value.map((r) => r.rule).join(", ");
    return err(appError("NotFound", `${owner}/${repo}/${rule} is not in the registry. ${short} has ${there ? `these rules: ${there}` : "no rules"}.`));
  }
  if (rule && version && picked.every((r) => r.version !== version)) {
    const known = await listedVersions(db, owner, repo, rule);
    return err(appError("NotFound", `${owner}/${repo}/${rule}@${version} is not in the registry.${known.length ? ` Listed versions: ${known.join(", ")}.` : ""}`));
  }
  const rules = [];
  for (const r of picked.filter((p) => p.status === "valid")) {
    const read = await readPublishedRule(db, { owner, repo, name: r.rule, version: r.version ?? "" });
    if (!read.ok) return read;
    if (!read.value) return err(dbFailure(`read ${owner}/${repo}/${r.rule}@${r.version}`, "the version row is missing"));
    rules.push(read.value);
  }
  return ok({ owner, repo, sha: sha.value, indexed: true, rules, rejected: picked.filter((p) => p.status === "rejected") });
};
