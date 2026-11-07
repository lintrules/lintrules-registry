import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";

// The local Docker database from docker-compose.yml, so dev and e2e need no secrets.
const LOCAL_DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/lintrules";

// Production needs every service; a build missing one fails, naming it. deploy.yml sets
// LINTRULES_DEPLOY on Vercel builds, and production functions say so in VERCEL_ENV. Dev, CI and
// previews fall back: local database, blob folder, Postgres search, anonymous GitHub.
const deploy = process.env.LINTRULES_DEPLOY || (process.env.VERCEL_ENV === "production" ? "production" : undefined);
const strict = deploy === "production";
const onDeploy = <T extends z.ZodType>(schema: T) => (strict ? schema : schema.optional());
const secret = z.string().min(1);

// The only reader of process.env on the server.
const env = z
  .object({
    DATABASE_URL: strict ? secret : secret.default(LOCAL_DATABASE_URL),
    DATABASE_URL_UNPOOLED: onDeploy(secret),
    BLOB_READ_WRITE_TOKEN: onDeploy(secret),
    // A Vercel function can only write under /tmp, so a preview without a blob token keeps rule files there.
    LINTRULES_BLOB_DIR: z.string().min(1).default(process.env.VERCEL === "1" ? join(tmpdir(), "lintrules-blobs") : ".blob-store"),
    // Search. Without all three, search answers from Postgres. Dev and CI make a rules-test-<run id>
    // namespace per run; production, and the previews that share its variables, set rules-prod.
    TURBOPUFFER_API_KEY: onDeploy(secret),
    TURBOPUFFER_REGION: onDeploy(secret),
    TURBOPUFFER_NAMESPACE: onDeploy(secret),
    // Replaces https://<region>.turbopuffer.com, for a proxy or to point search at a dead address.
    TURBOPUFFER_BASE_URL: z.url().optional(),
    CRON_SECRET: onDeploy(secret),
    // Indexing reads public repos through the lintrules GitHub App when its three variables are set,
    // and anonymously (60 requests an hour) when they are not. e2e points the API at a local fixture server.
    GITHUB_API_URL: z.url().default("https://api.github.com"),
    GITHUB_APP_ID: onDeploy(secret),
    GITHUB_APP_PRIVATE_KEY: onDeploy(secret),
    GITHUB_APP_INSTALLATION_ID: onDeploy(secret),
    // The site's own origin, for absolute links such as the OpenGraph image a shared rule page points at.
    NEXT_PUBLIC_SITE_URL: onDeploy(z.url()),
    // Where the validator runs Oxlint. Its JS plugins need more memory than a function has, so a
    // Vercel deploy runs it in a Vercel Sandbox (OIDC credentials); dev and CI run it here.
    LINTRULES_OXLINT: z.enum(["local", "sandbox"]).default(process.env.VERCEL === "1" ? "sandbox" : "local"),
    // The commit this build came from, inlined by next.config.ts; /api/health reports it.
    LINTRULES_COMMIT_SHA: z.string().min(1).default("local"),
  })
  // An empty variable counts as unset: CI passes a secret it does not have as "".
  .parse(
    Object.fromEntries(
      Object.entries({ ...process.env, LINTRULES_COMMIT_SHA: process.env.LINTRULES_COMMIT_SHA }).filter(([, v]) => v !== ""),
    ),
  );

export { env };
