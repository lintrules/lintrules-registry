import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "./contract/openapi.json",
  output: { path: "./src/_generated/contract", importFileExtension: ".js" },
  plugins: ["@hey-api/typescript", "zod"],
});
