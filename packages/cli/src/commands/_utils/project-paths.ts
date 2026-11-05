import { join } from "node:path";

const projectPaths = (cwd: string) => ({ rulesDir: join(cwd, "lint-rules"), lockPath: join(cwd, "lintrules.lock") });

export { projectPaths };
