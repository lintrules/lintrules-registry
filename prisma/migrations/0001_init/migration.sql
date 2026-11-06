-- CreateEnum
CREATE TYPE "VersionStatus" AS ENUM ('pending', 'valid', 'rejected');

-- CreateEnum
CREATE TYPE "PublishJobStatus" AS ENUM ('queued', 'running', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "Publisher" (
    "id" TEXT NOT NULL,
    "login" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Publisher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rule" (
    "id" TEXT NOT NULL,
    "publisherId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RuleVersion" (
    "ruleId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "manifest" JSONB NOT NULL,
    "status" "VersionStatus" NOT NULL DEFAULT 'pending',
    "blobKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RuleVersion_pkey" PRIMARY KEY ("ruleId","version")
);

-- CreateTable
CREATE TABLE "PublishJob" (
    "id" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT,
    "ruleId" TEXT,
    "status" "PublishJobStatus" NOT NULL DEFAULT 'queued',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublishJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Publisher_login_key" ON "Publisher"("login");

-- CreateIndex
CREATE UNIQUE INDEX "Rule_publisherId_name_key" ON "Rule"("publisherId", "name");

-- CreateIndex
CREATE INDEX "RuleVersion_ruleId_status_idx" ON "RuleVersion"("ruleId", "status");

-- CreateIndex
CREATE INDEX "PublishJob_owner_name_idx" ON "PublishJob"("owner", "name");

-- AddForeignKey
ALTER TABLE "Rule" ADD CONSTRAINT "Rule_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "Publisher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RuleVersion" ADD CONSTRAINT "RuleVersion_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublishJob" ADD CONSTRAINT "PublishJob_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- A valid version is immutable: its content can never change under the same (ruleId, version).
-- Only status may move, so a valid version can still be pulled.
CREATE FUNCTION "rule_version_valid_is_immutable"() RETURNS trigger AS $$
BEGIN
    IF OLD."status" = 'valid' AND (
        NEW."ruleId" IS DISTINCT FROM OLD."ruleId" OR
        NEW."version" IS DISTINCT FROM OLD."version" OR
        NEW."hash" IS DISTINCT FROM OLD."hash" OR
        NEW."manifest"::text IS DISTINCT FROM OLD."manifest"::text OR
        NEW."blobKey" IS DISTINCT FROM OLD."blobKey"
    ) THEN
        RAISE EXCEPTION 'RuleVersion %@% is valid and immutable', OLD."ruleId", OLD."version"
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "RuleVersion_valid_is_immutable"
    BEFORE UPDATE ON "RuleVersion"
    FOR EACH ROW EXECUTE FUNCTION "rule_version_valid_is_immutable"();
