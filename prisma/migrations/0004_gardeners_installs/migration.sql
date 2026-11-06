-- CreateTable
CREATE TABLE "Gardener" (
    "githubId" BIGINT NOT NULL,
    "login" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "verifiedNote" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Gardener_pkey" PRIMARY KEY ("githubId")
);

-- CreateTable
CREATE TABLE "InstallDay" (
    "ruleId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "InstallDay_pkey" PRIMARY KEY ("ruleId","day")
);

-- CreateTable
CREATE TABLE "InstallPlant" (
    "ruleId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "project" TEXT NOT NULL,

    CONSTRAINT "InstallPlant_pkey" PRIMARY KEY ("ruleId","day","project")
);

-- AddForeignKey
ALTER TABLE "InstallDay" ADD CONSTRAINT "InstallDay_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstallPlant" ADD CONSTRAINT "InstallPlant_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The lintrules org is the first verified gardener. 352745252 is its id from GET /users/lintrules.
INSERT INTO "Gardener" ("githubId", "login", "verifiedAt", "verifiedNote", "updatedAt")
VALUES (352745252, 'lintrules', CURRENT_TIMESTAMP, 'core team', CURRENT_TIMESTAMP);
