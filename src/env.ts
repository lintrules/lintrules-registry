import { z } from "zod";

// The local Docker database from docker-compose.yml, so dev and e2e need no secrets.
const LOCAL_DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/lintrules";

// The only reader of process.env on the server.
const env = z
  .object({
    DATABASE_URL: z.string().min(1).default(LOCAL_DATABASE_URL),
    DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
    BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
    LINTRULES_BLOB_DIR: z.string().min(1).default(".blob-store"),
    // Search. Without all three, search answers from Postgres. Dev and CI make a rules-test-<run id>
    // namespace per run; staging and production set rules-staging and rules-prod.
    TURBOPUFFER_API_KEY: z.string().min(1).optional(),
    TURBOPUFFER_REGION: z.string().min(1).optional(),
    TURBOPUFFER_NAMESPACE: z.string().min(1).optional(),
    // Replaces https://<region>.turbopuffer.com, for a proxy or to point search at a dead address.
    TURBOPUFFER_BASE_URL: z.url().optional(),
    CRON_SECRET: z.string().min(1).optional(),
    // The site's own origin, for absolute links such as the OpenGraph image a shared rule page points at.
    NEXT_PUBLIC_SITE_URL: z.url().optional(),
    // Indexing reads public repos through the lintrules GitHub App when its three variables are set,
    // and anonymously (60 requests an hour) when they are not. e2e points the API at a local fixture server.
    GITHUB_API_URL: z.url().default("https://api.github.com"),
    GITHUB_APP_ID: z.string().min(1).optional(),
    GITHUB_APP_PRIVATE_KEY: z.string().min(1).optional(),
    GITHUB_APP_INSTALLATION_ID: z.string().min(1).optional(),
  })
  // An empty variable counts as unset: CI passes a secret it does not have as "".
  .parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));

export { env };
