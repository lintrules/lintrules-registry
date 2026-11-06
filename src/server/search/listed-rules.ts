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
        publisher: { select: { login: true } },
        versions: { where: { status: "valid" }, select: { version: true, manifest: true } },
      },
    }),
  );
  if (!found.ok) return err(dbFailure("list rules", found.error));
  const rules = found.value.flatMap((r) => {
    const latest = r.versions.toSorted(byVersion).at(-1);
    const manifest = searchManifestSchema.safeParse(latest?.manifest);
    if (!latest || !manifest.success) return [];
    // Verified gardeners arrive in R4; until then nobody is verified.
    return [{ id: r.id, owner: r.publisher.login, repo: r.repo, name: r.name, installs: r.installs, verified: false, version: latest.version, manifest: manifest.data }];
  });
  const listed: Result<{ rules: typeof rules; last: string | undefined }, AppError> = ok({ rules, last: found.value.at(-1)?.id });
  return listed;
};
