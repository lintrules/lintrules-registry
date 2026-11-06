import { join } from "node:path";
import { env } from "../env";

// Published rules live on disk until the database lands: <dir>/<owner>/<name>/<version>/.
export const registryDir = () => env.LINTRULES_REGISTRY_DIR ?? join(process.cwd(), "registry-data");
