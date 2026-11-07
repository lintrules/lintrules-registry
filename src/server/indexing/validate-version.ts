import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { z } from "zod";
import type { openSandboxOxlint } from "./sandbox-oxlint";
import { appError, type AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { parseJson } from "../result/parse-json";
import { err, ok, type Result } from "../result/result";

type Check = { linter: string; passed: boolean };
type Validated = { version: string | null; problems: string[]; checks: Check[] };

const headerSchema = z.object({ id: z.string(), version: z.string(), linters: z.array(z.string()).default([]) });
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

const writeTree = async (root: string, files: readonly { path: string; content: string }[]) => {
  for (const f of files) {
    const target = resolve(root, f.path);
    if (!target.startsWith(`${root}${sep}`)) return err(`${f.path}: is outside the rule folder`);
    const made = await fromPromise(mkdir(dirname(target), { recursive: true }).then(() => writeFile(target, f.content)));
    if (!made.ok) return err(made.error);
  }
  return ok(undefined);
};

// Runs the same validator as `lintrules test` on one rule folder's files, staged in a temporary
// folder of their own. check.js only ever runs inside the validator's QuickJS sandbox, under its CPU
// and memory limits; rule.yml and lintrule.json are read as data.
export const validateVersion = async (
  name: string,
  files: readonly { path: string; content: string }[],
  oxlint: ReturnType<typeof openSandboxOxlint> | null,
): Promise<Result<Validated, AppError>> => {
  const raw = parseJson(files.find((f) => f.path === "lintrule.json")?.content ?? "");
  const header = headerSchema.safeParse(raw.ok ? raw.value : null);
  const version = header.success && SEMVER.test(header.data.version) ? header.data.version : null;
  const linters = header.success ? header.data.linters : [];
  if (header.success && header.data.id !== name)
    return ok({ version, checks: [], problems: [`lintrule.json: id is "${header.data.id}", but the rule lives in lint-rules/${name}/; they must match`] });

  const made = await fromPromise(mkdtemp(join(tmpdir(), "lintrules-index-")));
  if (!made.ok) return err(appError("Internal", "the registry could not stage the rule for validation", { cause: made.error }));
  const dir = join(made.value, name);
  const written = await writeTree(dir, files);
  const validated = written.ok ? await fromPromise(import(/* turbopackIgnore: true */ "@lintrules/validator").then((v) => v.validateRule(dir, { offline: false, ...(oxlint ? { oxlint: oxlint.host } : {}) }))) : null;
  const cleaned = await fromPromise(rm(made.value, { recursive: true, force: true }));
  if (!cleaned.ok) return err(appError("Internal", "the registry could not remove a staged rule", { cause: cleaned.error }));
  if (!written.ok) return typeof written.error === "string" ? ok({ version, checks: [], problems: [written.error] }) : err(appError("Internal", "the registry could not stage the rule for validation", { cause: written.error }));
  if (!validated?.ok) return err(appError("Internal", `the validator crashed on lint-rules/${name}`, { cause: validated?.error }));
  // A sandbox that failed says nothing about the rule, so the plant fails and can be retried.
  const unavailable = oxlint?.failure();
  if (unavailable) return err(appError("Internal", `${unavailable}; try again in a minute`, { unavailable: true }));
  const { problems } = validated.value;
  // The validator lints the fixtures only once the manifest, matcher and fixtures are sound.
  const linted = problems.every((p) => linters.some((l) => p.startsWith(`${l}:`)));
  return ok({ version, problems, checks: linted ? linters.map((linter) => ({ linter, passed: !problems.some((p) => p.startsWith(`${linter}:`)) })) : [] });
};
