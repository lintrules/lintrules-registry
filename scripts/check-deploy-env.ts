import { z } from "zod";

// First step of a Vercel build: loads src/env.ts as the deployed functions will, so a staging or
// production build missing a variable fails here, naming it, before anything migrates or deploys.
const loaded = await import("../src/env").then(
  () => null,
  (e: unknown) => e,
);
if (loaded instanceof z.ZodError) {
  const names = [...new Set(loaded.issues.map((i) => i.path.join(".")))];
  console.error(`check-deploy-env: this ${process.env.LINTRULES_DEPLOY ?? "build"} is missing or has invalid: ${names.join(", ")}. Set them on the Vercel project, then redeploy.`);
  process.exitCode = 1;
} else if (loaded !== null) {
  console.error("check-deploy-env: src/env.ts failed to load", loaded);
  process.exitCode = 1;
} else {
  console.log(`check-deploy-env: every variable this ${process.env.LINTRULES_DEPLOY ?? "build"} needs is set.`);
}
