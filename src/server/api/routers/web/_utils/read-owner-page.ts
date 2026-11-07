import type { PrismaClient } from "@prisma/client";
import { appError } from "../../../../result/app-error";
import { err, ok } from "../../../../result/result";
import { listedRules } from "../../../../search/listed-rules";
import { weekInstalls } from "./week-installs";

const MAX_RULES = 200;

// A gardener's listed rules, most installed first. An owner with none is not in the registry.
export const readOwnerPage = async (db: PrismaClient, owner: string, now = new Date()) => {
  const found = await listedRules(db, { where: { publisher: { login: owner } }, take: MAX_RULES, orderBy: [{ installs: "desc" }, { name: "asc" }] });
  if (!found.ok) return found;
  const rules = found.value.rules;
  if (rules.length === 0) return err(appError("NotFound", `${owner} has no rules in the registry.`));
  const week = await weekInstalls(db, rules.map((r) => r.id), now);
  if (!week.ok) return week;
  const rows = rules.map((r) => ({ repo: r.repo, name: r.name, summary: r.manifest.summary, version: r.version, installs: r.installs, week: week.value.get(r.id) ?? 0 }));
  return ok({
    owner,
    verified: rules[0]?.verified ?? false,
    installs: rows.reduce((sum, r) => sum + r.installs, 0),
    week: rows.reduce((sum, r) => sum + r.week, 0),
    rules: rows,
  });
};
