import { z } from "zod";

// The only reader of process.env on the server. R1 adds the database and storage variables here.
const env = z.object({ LINTRULES_REGISTRY_DIR: z.string().min(1).optional() }).parse(process.env);

export { env };
