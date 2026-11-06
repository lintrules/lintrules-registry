import { defineConfig } from "oxlint";

const CLI = "packages/cli/src";
const boundary = (file: string, reason: string) => ({ file: `${CLI}/${file}`, reason });

// Each raw API is allowed in exactly one wrapper file. Exceptions only shrink: a listed file that no
// longer needs the API fails lint.
const raw = (name: string, use: string) => ({ name, message: `Use ${use} instead.` });

export default defineConfig({
  plugins: ["typescript", "unicorn", "import", "react", "nextjs", "node"],
  categories: { correctness: "off" },
  jsPlugins: [{ name: "lintrules", specifier: "@lintrules/eslint-plugin" }],
  ignorePatterns: [".next/**", "registry-data/**", "e2e/fixtures/**", "lint-rules/**", "tooling/lint-rules/**", "**/_generated/**", "**/dist/**", "next-env.d.ts"],
  rules: {
    "lintrules/rule-error": "error",
    "lintrules/no-em-dash": "error",
    "lintrules/max-comment-lines": "error",
    "lintrules/no-unexplained-as-never": "error",
    "lintrules/no-vague-name": "error",
    "lintrules/no-types-file": "error",
    "lintrules/no-generic-shared-dir": "error",
    "lintrules/no-cross-subtree-private-import": "error",
    "lintrules/no-single-use-function": "error",
    "lintrules/no-font-outside-definitions": "error",
    "no-debugger": "error",
    "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  },
  overrides: [
    {
      files: ["src/**/*.ts", "src/**/*.tsx"],
      rules: {
        "no-console": "error",
        "node/no-process-env": "error",
        "lintrules/no-let": "error",
        "lintrules/no-throw": ["error", { exceptions: [{ file: "src/server/result/to-trpc-error.ts", reason: "the one throw, at the tRPC edge" }] }],
        "lintrules/no-try": ["error", { exceptions: [{ file: "src/server/result/parse-json.ts", reason: "the JSON boundary" }] }],
        "lintrules/no-promise-catch": "error",
        "lintrules/no-raw-json-parse": ["error", { exceptions: [{ file: "src/server/result/parse-json.ts", reason: "the JSON boundary" }] }],
        "lintrules/single-prisma-client": "error",
        "lintrules/require-prisma-select": "error",
        "lintrules/no-unsafe-raw-query": "error",
        "lintrules/no-unsafe-db-import": "error",
        "lintrules/no-db-in-page": "error",
        "lintrules/no-inline-query-options": "error",
        "lintrules/require-colocated-query-file": "error",
        "lintrules/require-colocated-skeleton": "error",
        "lintrules/pure-query-file": "error",
        "lintrules/no-awaited-prefetch": "error",
        "lintrules/prefetch-needs-hydrate": "error",
        "lintrules/no-shadow-on-surface": "error",
        "nextjs/no-html-link-for-pages": "error",
        "nextjs/no-img-element": "error",
        "nextjs/no-head-element": "error",
        "nextjs/no-css-tags": "error",
        "nextjs/no-page-custom-font": "error",
        "nextjs/google-font-display": "error",
        "react/jsx-key": "error",
        "react/rules-of-hooks": "error",
        "no-restricted-imports": ["error", { paths: [{ name: "next/link", message: "Use PrefetchLink from ~/components/prefetch-link." }] }],
      },
    },
    {
      files: ["src/app/**/*.tsx", "src/components/**/*.tsx", "src/components/**/*.ts"],
      rules: {
        "lintrules/no-hardcoded-color": "error",
        "lintrules/theme-radius": "error",
        "lintrules/no-hand-built-card": "error",
        "lintrules/no-arbitrary-tailwind-value": "error",
        "lintrules/no-restyled-primitive": "error",
        "lintrules/no-inline-svg-illustration": "error",
        "react/forbid-elements": [
          "error",
          {
            forbid: [
              { element: "button", message: "Use <Button> from ~/components/ui/button." },
              { element: "input", message: "Use <Input> from ~/components/ui/input." },
              { element: "textarea", message: "Use <Textarea> from ~/components/ui/textarea." },
              { element: "select", message: "Use <Select> from ~/components/ui/select." },
              { element: "dialog", message: "Use <Dialog> from ~/components/ui/dialog." },
            ],
          },
        ],
      },
    },
    { files: ["src/env.ts"], rules: { "node/no-process-env": "off" } },
    { files: ["src/components/prefetch-link.tsx"], rules: { "no-restricted-imports": "off" } },
    {
      // The vendored shadcn primitives are where raw styling is allowed to live.
      files: ["src/components/ui/**"],
      rules: {
        "lintrules/no-hardcoded-color": "off",
        "lintrules/theme-radius": "off",
        "lintrules/no-hand-built-card": "off",
        "lintrules/no-arbitrary-tailwind-value": "off",
        "lintrules/no-restyled-primitive": "off",
        "lintrules/no-inline-svg-illustration": "off",
        "react/forbid-elements": "off",
      },
    },
    {
      files: ["src/app/**/*.tsx", "src/server/api/routers/**/*.ts", "src/**/_utils/**", "src/**/_components/**"],
      rules: {
        "lintrules/one-value-export-per-file": "error",
        "lintrules/no-exported-types": "error",
      },
    },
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
      files: ["**/*.test.ts", "**/*.test.tsx", "e2e/**/*.ts", `${CLI}/_test/**`],
      rules: {
        "node/no-process-env": "off",
        "lintrules/require-prisma-select": "off",
        "lintrules/no-font-outside-definitions": "off",
        "lintrules/no-mock-own-db": "error",
        "lintrules/no-mock-own-module": "error",
        "lintrules/no-hand-built-trpc-ctx": "error",
        "lintrules/no-process-env-write": "error",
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
