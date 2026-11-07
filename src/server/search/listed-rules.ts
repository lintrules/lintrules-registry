import type { Prisma, PrismaClient } from "@prisma/client";
import { byVersion } from "../registry/by-version";
import { dbFailure } from "../registry/db-failure";
import type { AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { searchManifestSchema } from "./search-manifest-schema";

type Page = {
  readonly where?: Prisma.RuleWhereInput;
  readonly after?: string;
  readonly take: number;
  readonly orderBy?: readonly Prisma.RuleOrderByWithRelationInput[];
};

// A rule is listed once it has a valid version; it is described by its newest valid manifest. `last`
// is the id to continue after, also when a row on this page was skipped for an unreadable manifest.
export const listedRules = async (db: PrismaClient, page: Page) => {
  const found = await fromPromise(
    db.rule.findMany({
      where: { AND: [page.where ?? {}, { versions: { some: { status: "valid" } } }] },
      orderBy: [...(page.orderBy ?? []), { id: "asc" }],
      take: page.take,
      ...(page.after ? { cursor: { id: page.after }, skip: 1 } : {}),
      select: {
        id: true,
        repo: true,
        name: true,
        installs: true,
        createdAt: true,
        publisher: { select: { login: true } },
        versions: { where: { status: "valid" }, select: { version: true, manifest: true } },
      },
    }),
  );
  if (!found.ok) return err(dbFailure("list rules", found.error));
  // A badge belongs to a GitHub id; Gardener.login is the login that id last answered to.
  const logins = [...new Set(found.value.map((r) => r.publisher.login))];
  const gardeners = await fromPromise(db.gardener.findMany({ where: { login: { in: logins }, verifiedAt: { not: null } }, select: { login: true } }));
  if (!gardeners.ok) return err(dbFailure("list verified gardeners", gardeners.error));
  const verified = new Set(gardeners.value.map((g) => g.login));
  const rules = found.value.flatMap((r) => {
    const latest = r.versions.toSorted(byVersion).at(-1);
    const manifest = searchManifestSchema.safeParse(latest?.manifest);
    if (!latest || !manifest.success) return [];
    return [{ id: r.id, owner: r.publisher.login, repo: r.repo, name: r.name, installs: r.installs, createdAt: r.createdAt, verified: verified.has(r.publisher.login), version: latest.version, manifest: manifest.data }];
  });
  const listed: Result<{ rules: typeof rules; last: string | undefined }, AppError> = ok({ rules, last: found.value.at(-1)?.id });
  return listed;
};
