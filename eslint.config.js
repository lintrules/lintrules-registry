import tseslint from "typescript-eslint";
import lintrules from "@lintrules/eslint-plugin";

// Only the rules that need the TypeScript checker, which Oxlint's JS plugins don't get.
// Everything else is in oxlint.config.ts.
export default tseslint.config(
  { ignores: [".next", "next-env.d.ts", "registry-data", "lint-rules", "tooling", "**/dist", "**/_generated"] },
  {
    files: ["src/**/*.{ts,tsx}", "packages/cli/src/**/*.ts", "scripts/**/*.ts"],
    ignores: ["**/*.test.ts", "packages/cli/src/_test/**"],
    plugins: { lintrules },
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      "lintrules/rule-error": "error",
      "lintrules/must-use-result": "error",
      "lintrules/no-unchecked-cast": [
        "error",
        { exceptions: [{ file: "packages/cli/src/core/system/env.ts", reason: "builds the typed env from its own allowlists" }] },
      ],
    },
  },
);
