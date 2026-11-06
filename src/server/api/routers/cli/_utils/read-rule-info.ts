import type { PrismaClient } from "@prisma/client";
import { getRuleFiles } from "../../../../blob/get-rule-files";
import { appError } from "../../../../result/app-error";
import { err, ok } from "../../../../result/result";
import { searchManifestSchema } from "../../../../search/search-manifest-schema";
import { findValidVersions } from "./find-valid-versions";

// What `lintrules info` and the rule page show: the manifest, what the rule ships and its versions.
// Reads Postgres and the blob store only, never the search index.
export const readRuleInfo = async (db: PrismaClient, ref: { owner: string; repo: string; rule: string; version?: string | undefined }) => {
  const { owner, repo, rule, version } = ref;
  const id = `${owner}/${repo}/${rule}`;
  const found = await findValidVersions(db, { owner, repo, rule });
  if (!found.ok) return found;
  const { versions, installs } = found.value;
  const picked = version ? versions.find((v) => v.version === version) : versions[0];
  if (!picked)
    return err(appError("NotFound", `${id}@${version} is not in the registry. Listed versions: ${versions.map((v) => v.version).join(", ")}.`));
  const manifest = searchManifestSchema.safeParse(picked.manifest);
  if (!manifest.success) return err(appError("Internal", `${id}@${picked.version} has an unreadable lintrule.json.`));
  const files = await getRuleFiles(picked.blobKey);
  if (!files.ok) return files;
  return ok({
    owner,
    repo,
    rule,
    version: picked.version,
    hash: picked.hash,
    publishedAt: picked.createdAt.toISOString(),
    installs,
    // Verified gardeners arrive in R4; until then nobody is verified.
    verified: false,
    manifest: manifest.data,
    files: (files.value ?? []).map((f) => ({ path: f.path })),
    versions: versions.map((v) => v.version),
  });
};
