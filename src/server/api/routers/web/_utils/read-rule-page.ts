import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { getRuleFiles } from "../../../../blob/get-rule-files";
import { byVersion } from "../../../../registry/by-version";
import { dbFailure } from "../../../../registry/db-failure";
import { appError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok } from "../../../../result/result";
import { searchManifestSchema } from "../../../../search/search-manifest-schema";
import { gardenerVerified } from "./gardener-verified";
import { ruleFixtures } from "./rule-fixtures";
import { weekInstalls } from "./week-installs";

const checksSchema = z.array(z.object({ linter: z.string(), passed: z.boolean() }));

// Everything the rule page shows but its activity: the newest valid version's manifest, checks and
// fixtures, every valid version, and the rule's install counts.
export const readRulePage = async (db: PrismaClient, ref: { owner: string; repo: string; rule: string }, now = new Date()) => {
  const id = `${ref.owner}/${ref.repo}/${ref.rule}`;
  const found = await fromPromise(
    db.rule.findFirst({
      where: { name: ref.rule, repo: ref.repo, publisher: { login: ref.owner } },
      select: {
        id: true,
        installs: true,
        createdAt: true,
        versions: { where: { status: "valid" }, select: { version: true, hash: true, manifest: true, blobKey: true, checks: true, createdAt: true } },
      },
    }),
  );
  if (!found.ok) return err(dbFailure(`look up ${id}`, found.error));
  const versions = (found.value?.versions ?? []).toSorted(byVersion).reverse();
  const latest = versions[0];
  if (!found.value || !latest) return err(appError("NotFound", `${id} is not in the registry.`));
  const manifest = searchManifestSchema.safeParse(latest.manifest);
  if (!manifest.success) return err(appError("Internal", `${id}@${latest.version} has an unreadable lintrule.json.`));
  const [files, verified, week] = await Promise.all([getRuleFiles(latest.blobKey), gardenerVerified(db, ref.owner), weekInstalls(db, [found.value.id], now)]);
  if (!files.ok) return files;
  if (!verified.ok) return verified;
  if (!week.ok) return week;
  const shipped = files.value ?? [];
  const m = manifest.data;
  const checks = checksSchema.safeParse(latest.checks ?? []);
  return ok({
    ...ref,
    summary: m.summary,
    guards: m.guards,
    version: latest.version,
    versions: versions.map((v) => ({ version: v.version, hash: v.hash, publishedAt: v.createdAt.toISOString() })),
    firstSeen: found.value.createdAt.toISOString(),
    installs: found.value.installs,
    week: week.value.get(found.value.id) ?? 0,
    verified: verified.value,
    fixKind: m.fixKind,
    languages: m.languages,
    linters: m.linters,
    libraries: m.libraries,
    tags: m.tags,
    helpers: m.helpers,
    runsCheck: shipped.some((f) => f.path === "check.js"),
    checks: checks.success ? checks.data : [],
    fixtures: ruleFixtures(shipped),
  });
};
