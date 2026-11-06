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
  })
  .parse(process.env);

export { env };
