import { cpSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

// Publishes every rule folder under <source> as owner "lintrules" at its manifest version.
const [source = "../lintrules/rules", target = process.env.LINTRULES_REGISTRY_DIR ?? "registry-data"] = process.argv.slice(2);

for (const name of readdirSync(source)) {
  const dir = join(source, name);
  if (!existsSync(join(dir, "lintrule.json"))) continue;
  const { version } = z.object({ version: z.string() }).parse(JSON.parse(readFileSync(join(dir, "lintrule.json"), "utf8")));
  cpSync(dir, join(target, "lintrules", name, version), { recursive: true });
  console.log(`published lintrules/${name}@${version}`);
}
