import type { PrismaClient } from "@prisma/client";
import { publishVersion } from "../registry/publish-version";
import { fromPromise } from "../result/from-promise";

type Plant = {
  readonly name: string;
  readonly summary: string;
  readonly tags?: readonly string[];
  readonly libraries?: readonly string[];
  readonly linters?: readonly string[];
  readonly fixKind?: "fix" | "suggestion" | "none";
  readonly installs?: number;
  readonly status?: "valid" | "pending";
};

// The rules search tests look for, under one owner per test file so filtering by owner isolates them.
export const GARDEN: readonly Plant[] = [
  { name: "no-em-dash", summary: "No em dash characters in strings, comments, or JSX text.", tags: ["writing"], linters: ["eslint", "oxlint"] },
  { name: "no-floating-promises-lite", summary: "Await or void every promise so a rejection is never dropped.", tags: ["async"], fixKind: "suggestion" },
  { name: "prefer-stub-env", summary: "Change env vars in tests only with vi.stubEnv.", tags: ["testing"], libraries: ["vitest"], fixKind: "fix", linters: ["eslint"] },
  { name: "dash-counter", summary: "Counts every dash, em dash included, in a report.", installs: 1 },
  { name: "react-prop-case", summary: "React props use camel case.", libraries: ["react"], installs: 50 },
  { name: "react-hook-deps", summary: "React props use camel case.", libraries: ["react"], installs: 0 },
  { name: "secret-rule", summary: "A pending rule nobody may find.", status: "pending" },
];

// Publishes the garden for `owner` in Postgres, the source of truth the index is built from, and
// returns the first failure.
export const plantGarden = async (db: PrismaClient, owner: string) => {
  const failures = [];
  for (const p of GARDEN) {
    const manifest = {
      id: p.name,
      version: "1.0.0",
      summary: p.summary,
      guards: "Tests.",
      languages: ["TypeScript"],
      linters: p.linters ?? ["oxlint"],
      fixKind: p.fixKind ?? "none",
      license: "MIT",
      tags: p.tags ?? [],
      libraries: p.libraries ?? [],
    };
    const files = [
      { path: "lintrule.json", content: JSON.stringify(manifest) },
      { path: "rule.yml", content: `rule:\n  pattern: ${owner.replaceAll("-", "_")}_${p.name.replaceAll("-", "_")}\n` },
    ];
    const published = await publishVersion(db, { owner, repo: "garden", name: p.name, version: "1.0.0", status: p.status ?? "valid", files });
    if (!published.ok) failures.push(published.error.message);
    // Installs are seeded as a past day's count too, so the install sync leaves them as they are.
    const rule = p.installs ? await fromPromise(db.rule.findFirst({ where: { name: p.name, repo: "garden", publisher: { login: owner } }, select: { id: true } })) : null;
    const counted =
      p.installs && rule?.ok && rule.value
        ? await fromPromise(
            db.rule.update({
              where: { id: rule.value.id },
              data: { installs: p.installs, installDays: { create: { day: new Date("2026-01-01"), count: p.installs } } },
              select: { id: true },
            }),
          )
        : null;
    if (counted && !counted.ok) failures.push(String(counted.error));
  }
  return failures[0] ?? null;
};
