import { z } from "zod";

// The local Docker database from docker-compose.yml, so dev and e2e need no secrets.
const LOCAL_DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/lintrules";

// CI passes a secret it does not have as an empty string; that means unset.
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

// The only reader of process.env on the server.
const env = z
  .object({
    DATABASE_URL: z.string().min(1).default(LOCAL_DATABASE_URL),
    DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
    BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
    LINTRULES_BLOB_DIR: z.string().min(1).default(".blob-store"),
    // Search. Without all three, search answers from Postgres. Dev and CI make a rules-test-<run id>
    // namespace per run; staging and production set rules-staging and rules-prod.
    TURBOPUFFER_API_KEY: optional(z.string().min(1)),
    TURBOPUFFER_REGION: optional(z.string().min(1)),
    TURBOPUFFER_NAMESPACE: optional(z.string().min(1)),
    // Replaces https://<region>.turbopuffer.com, for a proxy or to point search at a dead address.
    TURBOPUFFER_BASE_URL: optional(z.url()),
    CRON_SECRET: optional(z.string().min(1)),
  })
  .parse(process.env);

export { env };
