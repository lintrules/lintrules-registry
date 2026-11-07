# AGENTS.md: lintrules-registry

The lintrules.sh registry (a Next.js app) and the `lintrules` CLI (`packages/cli`). Most rules below are enforced; the enforcing check is named after each.

## Layout

- `src/server/api/routers/cli/`: the tRPC router the CLI calls. One procedure per file, its input and output in `<procedure>.schema.ts`, helpers in `_utils/`. Procedures return Results internally and throw once, at the edge, through `orTRPCError`.
- `packages/cli/src/`: only `bin.ts`, `commands/`, `clients/`, `core/`, `_generated/`, `_test/` (`structure.contract.test.ts`).
  - `core/` touches no outside world except through its one wrapper per raw API. It imports only `core/` and `_generated/`.
  - `clients/` talks to something (the registry). It never imports `commands/`.
  - `commands/<name>/` is `<name>.options.ts` + `index.ts`. Helpers shared by commands live in `commands/_utils/`.
- `tooling/lint-rules/`: this repo's own lint rules, installed with `lintrules add ./tooling/lint-rules/<id>`.
- `src/server/indexing/`: lists a rule the first time someone plants it. It reads one commit of a public GitHub repo (as the lintrules GitHub App when `GITHUB_APP_*` are set), runs `@lintrules/validator` in process, and stores each rule `valid` or `rejected`. On Vercel the validator's Oxlint runs in a Vercel Sandbox (`sandbox-oxlint.ts`, `LINTRULES_OXLINT`): with JS plugins it reserves about 6 GiB of address space, more than a function has. A sandbox failure fails the plant for a retry; it never rejects the rule.
- `src/app/`: the site. Pages are `/`, `/<owner>` and `/<owner>/<repo>/<rule>`. A page prefetches through `~/trpc/server` (`prefetch`, never awaited) and renders inside `HydrateClient`, which waits for those queries so the first HTML holds the data, also without JavaScript. Each data component in `_components/` reads its `<name>.query.ts` with `useQuery` and renders `<name>.skeleton.tsx` until it has data. Don't wrap data in `<Suspense>`: React moves a large boundary out of line behind a script, so readers without JavaScript would get the skeleton. `requireFound` is the one awaited query; it decides a 404 before any HTML is sent.
- `src/server/api/routers/web/`: the read procedures the pages use, on a tRPC instance of their own with no transformer, so the browser never loads superjson. Same layout as the CLI router. Presentational pieces live in `src/components/garden/`, illustrations as committed SVG files in `src/components/garden/illustrations/`.
- `e2e/`: end-to-end tests of the built CLI against a real `next start` registry.

## The CLI's rules

- **Errors are values.** Every function that can fail returns `Result<T, CliError>`. Build errors with `cliErr(tag, { code, what, remedy })`; `code` is a literal `<area>.<what_happened>` (`literal-error-code`). No `let`, `throw`, `try` or `.catch()` outside the boundary files (`no-let`, `no-throw`, `no-try`, `no-promise-catch`). A dropped Result fails lint (`must-use-result`).
- **One wrapper per raw API** (`no-raw-process`, `no-raw-json-parse`, `no-raw-ansi`, `no-restricted-imports`, `no-restricted-globals`): disk → `files`, HTTP → `httpJson` (only `callRegistry` uses it), JSON → `parseJson`, env → `env()`, terminal → `out`, questions → `prompt`, exit code → `run`. The allowed file for each is that rule's `exceptions` list in `oxlint.config.ts`; the list can only shrink.
- **Output has a level.** Only `out` writes: `heading`, `success`, `info`, `step`, `hint`, `warn`, `error`, `data`. A person at a TTY gets symbols; agents and pipes get `ok:` / `hint:` / `warning:` / `error:` / `fix:` lines. Results meant to be piped use `data`. A step that fails but lets the command continue is a `warn`.
- **A command's input is a zod schema.** `<name>.options.ts` exports one `cliInput.define({ usage, args, flags })`; schemas take zod as a parameter so startup never loads it (`imports.contract.test.ts`). Bad input is a `Usage` error, exit code 2. Positionals are declared optional in `bin.ts` so the schema, not cac, reports what is missing.
- **Nothing installs without a yes.** `add` and `update` print what each rule can touch, then ask. With no TTY they need `--yes`.
- **Server calls go through `callRegistry`.** It checks the input against the generated contract, maps every failure to a `CliError`, and parses the output. Never cast `unknown` (`no-unchecked-cast`).

## Enforced rules

Every rule below is checked by `scripts/lint-rules-coverage.contract.test.ts`: a lintrules rule must be installed in `lint-rules/`, locked, and on at `error`; a built-in rule must be on at `error`; a contract must have its test file. Write a new rule in `tooling/lint-rules/<id>/`, install it with `lintrules add ./tooling/lint-rules/<id>`, then add it here.

| Group | Rules | What they ban |
| --- | --- | --- |
| Errors and control flow | `no-let`, `no-throw`, `no-try`, `no-promise-catch`, `must-use-result`, `literal-error-code` | Mutable bindings, exceptions as control flow, dropped Results, computed error codes |
| One wrapper per raw API | `no-raw-process`, `no-raw-json-parse`, `no-raw-ansi`, `node/no-process-env`, `no-restricted-imports` | Raw `process`, `JSON.parse`, ANSI codes, `process.env` and raw modules outside their wrapper |
| Clean code | `no-console`, `max-comment-lines`, `no-em-dash`, `no-vague-name`, `no-single-use-function`, `no-unexplained-as-never`, `no-unchecked-cast` | Stray logs, long comments, long dashes, names like `data` or `helper`, one-caller wrappers, unexplained casts |
| One thing per file | `one-value-export-per-file`, `no-exported-types`, `no-types-file`, `no-generic-shared-dir`, `no-cross-subtree-private-import` | Grab-bag modules, `types.ts`, `src/lib` and `utils.ts`, reaching into another subtree's `_components` or `_utils` |
| UI and theme | `no-hardcoded-color`, `theme-radius`, `no-hand-built-card`, `no-arbitrary-tailwind-value`, `no-restyled-primitive`, `no-shadow-on-surface`, `no-inline-svg-illustration`, `react/forbid-elements`, `contract:no-stray-css` | Raw colors and radii, hand-built cards, arbitrary Tailwind values, restyled primitives, shadows on cards, inline drawing paths, native controls, CSS outside `globals.css` |
| Fonts | `no-font-outside-definitions`, `nextjs/no-page-custom-font`, `nextjs/google-font-display` | `next/font` calls, `@font-face`, font links and `font-family` anywhere but `src/styles/fonts.ts` |
| Data fetching | `no-inline-query-options`, `require-colocated-query-file`, `require-colocated-skeleton`, `pure-query-file`, `no-awaited-prefetch`, `prefetch-needs-hydrate` | Query options built inline, a component without its `.query.ts` and `.skeleton.tsx`, blocking prefetches, prefetches without `HydrateClient` |
| Next.js | `no-db-in-page`, `nextjs/no-html-link-for-pages`, `nextjs/no-img-element` | Database calls in `page.tsx` and `layout.tsx`, plain anchors and images, and `next/link` (use `PrefetchLink`, through `no-restricted-imports`) |
| Database | `single-prisma-client`, `require-prisma-select`, `no-unsafe-raw-query`, `no-unsafe-db-import` | A second Prisma client, unbounded writes, raw SQL outside TypedSQL, importing the db outside the tRPC context |
| Tests | `no-mock-own-db`, `no-mock-own-module`, `no-hand-built-trpc-ctx`, `no-call-order-assertion`, `no-process-env-write`, `prefer-stub-env`, `contract:e2e-coverage` | Mocking our own code or database, asserting call order, writing env directly, a command without e2e coverage on Linux and Windows |

## The contract

`pnpm contract:generate` writes `packages/cli/contract/openapi.json` from the router (`@trpc/openapi`), checks every output field is typed (`contract/check-spec.mjs`), and regenerates `src/_generated/contract/` (Hey API zod and types, plus `procedures.gen.ts`). Generated files are committed; CI fails when they are stale. Don't return `null` from an enum field: `@trpc/openapi` drops it from the enum, so use an explicit value such as `"none"` (`check-spec.mjs` fails on it).

## Tests

- Unit: co-located `*.test.ts` in `packages/cli/src`. Assert on the `CliError` `code` and on `out`'s text, never on colour codes. `_test/trpc-response.ts` replies in the real tRPC wire format, so registry calls run through `callRegistry`. Change env only with `vi.stubEnv` (`prefer-stub-env`).
- E2E: one `e2e/commands/<command>.e2e.test.ts` per command, each starting with `export const e2e = { os, paths, covers } satisfies E2eHeader`. Every registered command must be covered on Linux and Windows (`scripts/e2e-coverage.contract.test.ts`). Each test gets a fresh home and project folder and an environment built from scratch.
  - Run locally: `pnpm db:up && pnpm build && pnpm --filter lintrules build && pnpm test:e2e`. The e2e setup creates and migrates its own database in the Docker Postgres on port 5433, then drops it. Nothing is seeded: rules are planted from `e2e/_utils/git-fixture-server.ts`, which answers like the GitHub API from local git repos (tests push commits with `ctx().push`). One smoke test plants `E2E_GITHUB_REPO` from real GitHub and skips unless the `GITHUB_APP_*` variables are set.
- Search: Postgres is the source of truth and Turbopuffer only an index of it (`src/server/search/`). `RUN_DB=1 RUN_SEARCH=1 pnpm test` runs the search tests against a `rules-test-<run id>` namespace of their own, deleted at the end; without `TURBOPUFFER_API_KEY` they skip and say so, and the Postgres fallback tests still run. Tests and dev never write to `rules-prod`. `pnpm search:reindex` rebuilds `TURBOPUFFER_NAMESPACE` from Postgres; `pnpm search:check` compares row counts.
- Web: `pnpm build && pnpm test:web` runs Playwright against `next start`. Its global setup (`e2e/web/stack/`) makes a database and search namespace of its own and plants the garden in `e2e/web/stack/garden.ts` the way users do: git fixture commits, `indexRule`, `resolveRule` plants, then the install-sync cron. Set `WEB_E2E_SERVER_LOG=1` to see the server's output.
- Deploys: there is no staging. A PR gets a preview that reads production's variables and database (Doppler `lintrules/prd`, synced to Vercel's Production and Preview) and never migrates or plants; a push to `main` deploys and migrates production. The Vercel project is `lintrules-registry` in the personal scope `your-vercel-scope`.
- Everything: `doppler run --project lintrules --config dev -- pnpm verify` starts Postgres, migrates a fresh database and runs lint, typecheck, unit tests with the database, build, rule fixtures, CLI e2e and web e2e. Paste its summary in the PR body.

## Adding a command

1. `packages/cli/src/commands/<name>/<name>.options.ts` with `cliInput.define(...)`.
2. `index.ts` with `<name>Options.handle(async (input, cwd) => ...)` returning a Result.
3. Register it in `bin.ts` with a lazy `await import(...)`.
4. `e2e/commands/<name>.e2e.test.ts` covering `command:<name>` on `["linux", "windows"]`.

## Releasing the CLI

Bump `packages/cli/package.json` in the PR (CI fails otherwise). `cli-publish.yml` packs, checks the tarball against an allowlist (`scripts/check-publish-tree.mjs`), and publishes that exact tarball with npm provenance. Publishing from a laptop is blocked by `prepublishOnly`.
