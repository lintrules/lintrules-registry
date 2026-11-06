import { publicProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { ok } from "../../../result/result";
import { findValidVersions } from "./_utils/find-valid-versions";
import { listVersionsSchema } from "./list-versions.schema";

// Every valid version of a rule, newest first. Pending and rejected versions are never listed.
export const listVersions = publicProcedure
  .input(listVersionsSchema.input)
  .output(listVersionsSchema.output)
  .query(async ({ ctx, input }) => {
    const found = await findValidVersions(ctx.db, input.owner, input.name);
    return orTRPCError(
      found.ok
        ? ok({ versions: found.value.versions.map((v) => ({ version: v.version, hash: v.hash, publishedAt: v.createdAt.toISOString() })) })
        : found,
    );
  });
