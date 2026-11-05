import { defineConfig } from "oxlint";

const CLI = "packages/cli/src";
const boundary = (file: string, reason: string) => ({ file: `${CLI}/${file}`, reason });

// Each raw API is allowed in exactly one wrapper file. Exceptions only shrink: a listed file that no
// longer needs the API fails lint.
const raw = (name: string, use: string) => ({ name, message: `Use ${use} instead.` });

export default defineConfig({
  plugins: ["typescript", "unicorn", "import"],
  categories: { correctness: "off" },
  jsPlugins: [{ name: "lintrules", specifier: "@lintrules/eslint-plugin" }],
  ignorePatterns: [".next/**", "registry-data/**", "e2e/fixtures/**", "lint-rules/**", "tooling/lint-rules/**", "**/_generated/**", "**/dist/**", "next-env.d.ts"],
  rules: {
    "lintrules/rule-error": "error",
    "lintrules/no-em-dash": "error",
    "lintrules/max-comment-lines": "error",
    "lintrules/no-unexplained-as-never": "error",
    "no-debugger": "error",
    "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  },
  overrides: [
    {
      files: [`${CLI}/**/*.ts`],
      rules: {
        "no-console": "error",
        "lintrules/no-let": "error",
        "lintrules/no-throw": "error",
        "lintrules/literal-error-code": "error",
        "lintrules/no-promise-catch": "error",
        "lintrules/no-try": [
          "error",
          {
            exceptions: [
              boundary("core/errors/result.ts", "fromPromise and fromSync turn exceptions into Results"),
              boundary("core/errors/settle.ts", "the last net under every command"),
              boundary("core/system/files.ts", "the fs boundary"),
              boundary("core/system/http.ts", "the fetch boundary"),
            ],
          },
        ],
        "lintrules/no-raw-process": [
          "error",
          {
            exceptions: [
              boundary("core/terminal/out.ts", "the only writer to stdout and stderr"),
              boundary("core/terminal/prompt.ts", "the only reader of stdin"),
              boundary("core/system/env.ts", "the only reader of process.env"),
              boundary("core/run/run.ts", "the only place that sets the exit code"),
            ],
          },
        ],
        "lintrules/no-raw-json-parse": ["error", { exceptions: [boundary("core/json/parse-json.ts", "the JSON boundary")] }],
        "lintrules/no-raw-ansi": ["error", { exceptions: [boundary("core/terminal/out.ts", "decides colour per stream")] }],
        "no-restricted-globals": ["error", { name: "fetch", message: "Use callRegistry, or httpJson for a non-registry URL." }],
        "no-restricted-imports": [
          "error",
          {
            paths: [
              raw("node:fs", "files (core/system/files.ts)"),
              raw("node:fs/promises", "files (core/system/files.ts)"),
              raw("node:child_process", "a wrapper in core/system"),
              raw("@clack/prompts", "prompt (core/terminal/prompt.ts)"),
            ],
            patterns: [
              { group: ["**/core/system/http.js"], message: "Use callRegistry (clients/registry-api)." },
              { group: ["**/_generated/**"], allowTypeImports: true, message: "Only callRegistry imports the generated contract's values." },
            ],
          },
        ],
      },
    },
    { files: [`${CLI}/core/system/files.ts`, `${CLI}/core/terminal/prompt.ts`], rules: { "no-restricted-imports": "off" } },
    { files: [`${CLI}/core/system/http.ts`], rules: { "no-restricted-globals": "off" } },
    {
      files: [`${CLI}/clients/registry-api/registry-api.ts`],
      rules: {
        "no-restricted-imports": [
          "error",
          { paths: [raw("node:fs", "files"), raw("node:fs/promises", "files"), raw("node:child_process", "a wrapper in core/system")] },
        ],
      },
    },
    {
      files: [`${CLI}/bin.ts`, `${CLI}/commands/*/*.options.ts`],
      rules: {
        "no-restricted-imports": [
          "error",
          { paths: [{ name: "zod", allowTypeImports: true, message: "Schemas take zod as a parameter so startup never loads it." }] },
        ],
      },
    },
    {
      files: ["**/*.test.ts", "e2e/**/*.ts", `${CLI}/_test/**`],
      rules: {
        "lintrules/no-let": "off",
        "lintrules/no-throw": "off",
        "lintrules/no-try": "off",
        "lintrules/no-raw-process": "off",
        "lintrules/no-raw-json-parse": "off",
        "lintrules/no-raw-ansi": "off",
        "no-restricted-imports": "off",
        "no-restricted-globals": "off",
        "lintrules/prefer-stub-env": "error",
        "lintrules/no-call-order-assertion": "error",
      },
    },
  ],
});
