-- Plants per rule. R4 starts counting; search ranks by it from now on.
ALTER TABLE "Rule" ADD COLUMN "installs" INTEGER NOT NULL DEFAULT 0;

-- The manifest's summary as a column, so the Postgres search fallback can run full-text over it.
ALTER TABLE "RuleVersion" ADD COLUMN "summary" TEXT GENERATED ALWAYS AS ("manifest"->>'summary') STORED;
