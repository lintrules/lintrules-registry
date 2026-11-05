# AGENTS.md: lintrules-registry

The lintrules.sh registry (a Next.js app) and the `lintrules` CLI (`packages/cli`). Most rules below are enforced; the enforcing check is named after each.

## Layout

- `src/server/api/routers/cli/`: the tRPC router the CLI calls. One procedure per file, its input and output in `<procedure>.schema.ts`, helpers in `_utils/`. Procedures return Results internally and throw once, at the edge, with `toTRPCError`.
- `packages/cli/src/`: only `bin.ts`, `commands/`, `clients/`, `core/`, `_generated/`, `_test/` (`structure.contract.test.ts`).
  - `core/` touches no outside world except through its one wrapper per raw API. It imports only `core/` and `_generated/`.
  - `clients/` talks to something (the registry). It never imports `commands/`.
  - `commands/<name>/` is `<name>.options.ts` + `index.ts`. Helpers shared by commands live in `commands/_utils/`.
- `tooling/lint-rules/`: this repo's own lint rules, installed with `lintrules add ./tooling/lint-rules/<id>`.
- `e2e/`: end-to-end tests of the built CLI against a real `next start` registry.

## The CLI's rules

- **Errors are values.** Every function that can fail returns `Result<T, CliError>`. Build errors with `cliErr(tag, { code, what, remedy })`; `code` is a literal `<area>.<what_happened>` (`literal-error-code`). No `let`, `throw`, `try` or `.catch()` outside the boundary files (`no-let`, `no-throw`, `no-try`, `no-promise-catch`). A dropped Result fails lint (`must-use-result`).
- **One wrapper per raw API** (`no-raw-process`, `no-raw-json-parse`, `no-raw-ansi`, `no-restricted-imports`, `no-restricted-globals`): disk → `files`, HTTP → `httpJson` (only `callRegistry` uses it), JSON → `parseJson`, env → `env()`, terminal → `out`, questions → `prompt`, exit code → `run`. The allowed file for each is that rule's `exceptions` list in `oxlint.config.ts`; the list can only shrink.
- **Output has a level.** Only `out` writes: `heading`, `success`, `info`, `step`, `hint`, `warn`, `error`, `data`. A person at a TTY gets symbols; agents and pipes get `ok:` / `hint:` / `warning:` / `error:` / `fix:` lines. Results meant to be piped use `data`. A step that fails but lets the command continue is a `warn`.
- **A command's input is a zod schema.** `<name>.options.ts` exports one `cliInput.define({ usage, args, flags })`; schemas take zod as a parameter so startup never loads it (`imports.contract.test.ts`). Bad input is a `Usage` error, exit code 2. Positionals are declared optional in `bin.ts` so the schema, not cac, reports what is missing.
- **Nothing installs without a yes.** `add` and `update` print what each rule can touch, then ask. With no TTY they need `--yes`.
- **Server calls go through `callRegistry`.** It checks the input against the generated contract, maps every failure to a `CliError`, and parses the output. Never cast `unknown` (`no-unchecked-cast`).

## The contract

`pnpm contract:generate` writes `packages/cli/contract/openapi.json` from the router (`@trpc/openapi`), checks every output field is typed (`contract/check-spec.mjs`), and regenerates `src/_generated/contract/` (Hey API zod and types, plus `procedures.gen.ts`). Generated files are committed; CI fails when they are stale. Don't return `null` from an enum field: `@trpc/openapi` drops it from the enum, so use an explicit value such as `"none"` (`check-spec.mjs` fails on it).

## Tests

- Unit: co-located `*.test.ts` in `packages/cli/src`. Assert on the `CliError` `code` and on `out`'s text, never on colour codes. `_test/trpc-response.ts` replies in the real tRPC wire format, so registry calls run through `callRegistry`. Change env only with `vi.stubEnv` (`prefer-stub-env`).
- E2E: one `e2e/commands/<command>.e2e.test.ts` per command, each starting with `export const e2e = { os, paths, covers } satisfies E2eHeader`. Every registered command must be covered on Linux and Windows (`scripts/e2e-coverage.contract.test.ts`). Each test gets a fresh home and project folder and an environment built from scratch.
  - Run locally: `pnpm build && pnpm --filter lintrules build && pnpm test:e2e`.

## Adding a command

1. `packages/cli/src/commands/<name>/<name>.options.ts` with `cliInput.define(...)`.
2. `index.ts` with `<name>Options.handle(async (input, cwd) => ...)` returning a Result.
3. Register it in `bin.ts` with a lazy `await import(...)`.
4. `e2e/commands/<name>.e2e.test.ts` covering `command:<name>` on `["linux", "windows"]`.

## Releasing the CLI

Bump `packages/cli/package.json` in the PR (CI fails otherwise). `cli-publish.yml` packs, checks the tarball against an allowlist (`scripts/check-publish-tree.mjs`), and publishes that exact tarball with npm provenance. Publishing from a laptop is blocked by `prepublishOnly`.
