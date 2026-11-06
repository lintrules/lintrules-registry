import Turbopuffer from "@turbopuffer/turbopuffer";
import { env } from "../../env";

// The one Turbopuffer client. Without a key and a region (or base URL) there is none, and search
// answers from Postgres.
const client =
  env.TURBOPUFFER_API_KEY && (env.TURBOPUFFER_REGION || env.TURBOPUFFER_BASE_URL)
    ? new Turbopuffer({
        apiKey: env.TURBOPUFFER_API_KEY,
        ...(env.TURBOPUFFER_BASE_URL ? { baseURL: env.TURBOPUFFER_BASE_URL, region: null } : { region: env.TURBOPUFFER_REGION ?? null }),
        telemetry: false,
      })
    : null;

// The environment's search namespace, or a named one for tests and scripts. Null when search is off.
export const searchNamespace = (name: string | undefined = env.TURBOPUFFER_NAMESPACE) => (client && name ? client.namespace(name) : null);
