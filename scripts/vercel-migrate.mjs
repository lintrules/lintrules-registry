import { execFileSync } from "node:child_process";

// Staging and production migrate their own database from their build. Previews share staging's and
// never migrate. Hobby has no custom environments, so staging is a preview deploy of main and
// deploy.yml names the deploy in LINTRULES_DEPLOY.
const MIGRATE = new Set(["production", "staging"]);
const KINDS = new Set(["preview", "staging", "production"]);

/** @param {{ onVercel: boolean, vercelEnv?: string, deploy?: string }} build */
export const migrationPlan = ({ onVercel, vercelEnv, deploy }) => {
  const where = `LINTRULES_DEPLOY=${deploy ?? "unset"}, VERCEL_ENV=${vercelEnv ?? "unset"}`;
  if (!onVercel) return { migrate: false, reason: `not a Vercel build (${where})` };
  // A Vercel build that cannot say what it deploys would skip migrating and still go green.
  if (!deploy || !KINDS.has(deploy)) throw new Error(`LINTRULES_DEPLOY must be preview, staging or production on a Vercel build (${where}); refusing to guess whether to migrate.`);
  if ((deploy === "production") !== (vercelEnv === "production")) throw new Error(`LINTRULES_DEPLOY and VERCEL_ENV disagree (${where}); refusing to migrate the wrong database.`);
  return { migrate: MIGRATE.has(deploy), reason: where };
};

const main = () => {
  const plan = migrationPlan({ onVercel: process.env.VERCEL === "1", vercelEnv: process.env.VERCEL_ENV, deploy: process.env.LINTRULES_DEPLOY });
  if (!plan.migrate) {
    console.log(`Skipping prisma migrate deploy (${plan.reason}): migrations run on staging and production only, never on previews.`);
    return;
  }
  console.log(`Applying migrations (${plan.reason}).`);
  execFileSync("pnpm", ["run", "db:migrate"], { stdio: "inherit" });
};

if (import.meta.url === `file://${process.argv[1]}`) main();
