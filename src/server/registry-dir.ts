import { join } from "node:path";

// Published rules live on disk until the database lands: <dir>/<owner>/<name>/<version>/.
export const registryDir = () => process.env.LINTRULES_REGISTRY_DIR ?? join(process.cwd(), "registry-data");
