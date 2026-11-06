-- Rules are keyed by their repo too. Rows from before this migration were seeded from lintrules/lintrules.
ALTER TABLE "Rule" ADD COLUMN "repo" TEXT NOT NULL DEFAULT 'lintrules';
ALTER TABLE "Rule" ALTER COLUMN "repo" DROP DEFAULT;
DROP INDEX "Rule_publisherId_name_key";
CREATE UNIQUE INDEX "Rule_publisherId_repo_name_key" ON "Rule"("publisherId", "repo", "name");

-- AlterTable
ALTER TABLE "RuleVersion" ADD COLUMN "commitSha" TEXT,
ADD COLUMN "checks" JSONB,
ADD COLUMN "problems" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "IndexedCommit" (
    "owner" TEXT NOT NULL,
    "repo" TEXT NOT NULL,
    "sha" TEXT NOT NULL,
    "results" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IndexedCommit_pkey" PRIMARY KEY ("owner","repo","sha")
);
