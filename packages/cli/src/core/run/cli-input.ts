import type { CAC } from "cac";
import type { z } from "zod";
import { cliErr, type CliError } from "../errors/cli-error.js";
import { err, ok, type Result } from "../errors/result.js";
import { run } from "./run.js";

type Field = (zod: typeof z) => z.ZodType;
type Flag = { readonly flag: string; readonly help: string; readonly schema: Field };
type Args = Readonly<Record<string, Field>>;
type Flags = Readonly<Record<string, Flag>>;
type Known<T> = string extends keyof T ? Readonly<Record<never, never>> : T;
type InputOf<A extends Args, F extends Flags> = {
  -readonly [K in keyof Known<A> | keyof Known<F>]: K extends keyof Known<A>
    ? z.output<ReturnType<A[K]>>
    : K extends keyof Known<F>
      ? z.output<ReturnType<F[K]["schema"]>>
      : never;
};
type Spec<A extends Args, F extends Flags> = {
  readonly usage: string | undefined;
  readonly args: A | undefined;
  readonly flags: F | undefined;
  readonly handle: <Fn extends (input: InputOf<A, F>, ...rest: never[]) => unknown>(fn: Fn) => Fn;
};
type Words<S extends string> = S extends `${infer H} ${infer T}` ? H | Words<T> : S;
type ArgName<W extends string> = W extends `<...${infer N}>`
  ? N
  : W extends `[...${infer N}]`
    ? N
    : W extends `<${infer N}>`
      ? N
      : W extends `[${infer N}]`
        ? N
        : never;
type ArgNames<U extends string> = ArgName<Words<U>>;
// A usage whose <names> and the args' keys differ, in either direction, fails to compile.
type MatchesUsage<U extends string, A extends Args> = [ArgNames<U>] extends [keyof Known<A>]
  ? [keyof Known<A>] extends [ArgNames<U>]
    ? unknown
    : { argsMustMatchUsage: ArgNames<U> }
  : { argsMustMatchUsage: ArgNames<U> };

// Lets zod's own message through only when a schema sets one.
const DEFAULT_MESSAGE = "\u0000";
const ARG = /^[<[](\.\.\.)?([^>\]]+)[>\]]$/;

const argsOfUsage = (usage: string) =>
  usage
    .split(" ")
    .map((w) => ARG.exec(w))
    .filter((m) => m !== null)
    .map((m) => ({ name: m[2]!, variadic: m[1] !== undefined }));

const labelOf = (key: string, spec: { args: Args | undefined; flags: Flags | undefined }, usage: string) => {
  const flag = spec.flags?.[key];
  if (flag) return flag.flag.split(" ")[0]!;
  const arg = argsOfUsage(usage).find((a) => a.name === key);
  return arg?.variadic ? `<...${key}>` : `<${key}>`;
};

const validate = async (
  usage: string,
  spec: { usage: string | undefined; args: Args | undefined; flags: Flags | undefined },
  values: Record<string, unknown>,
): Promise<Result<Record<string, unknown>, CliError>> => {
  const fields = [
    ...Object.entries(spec.args ?? {}),
    ...Object.entries(spec.flags ?? {}).map(([k, f]) => [k, f.schema] as const),
  ];
  if (fields.length === 0) return ok({});
  const { z: zod } = await import("zod");
  const schema = zod.object(Object.fromEntries(fields.map(([key, f]) => [key, f(zod)])));
  const parsed = schema.safeParse(values, { error: () => DEFAULT_MESSAGE });
  if (parsed.success) return ok(parsed.data);
  const issue = parsed.error.issues[0]!;
  const key = String(issue.path[0] ?? "");
  const label = labelOf(key, spec, usage);
  const what =
    issue.message !== DEFAULT_MESSAGE
      ? issue.message
      : values[key] === undefined || (Array.isArray(values[key]) && values[key].length === 0)
        ? `missing ${label}`
        : `invalid ${label} ${JSON.stringify(values[key])}`;
  const flag = spec.flags?.[key];
  return err(
    cliErr("Usage", {
      code: "cli.invalid_input",
      what,
      remedy: flag ? `${flag.flag}: ${flag.help}` : `usage: ${spec.usage ?? `lintrules ${usage}`}`,
    }),
  );
};

const register = <A extends Args, F extends Flags>(
  cli: CAC,
  usage: string,
  description: string,
  spec: Spec<A, F>,
  handler: (input: InputOf<A, F>) => Promise<unknown>,
) => {
  const command = cli.command(usage, description);
  for (const f of Object.values(spec.flags ?? {})) command.option(f.flag, f.help);
  command.action(async (...actionArgs: unknown[]) => {
    const options = (actionArgs.at(-1) ?? {}) as Record<string, unknown>;
    const positional = Object.fromEntries(argsOfUsage(usage).map((a, i) => [a.name, actionArgs[i]]));
    // mri turns numeric-looking values into numbers; schemas see what the person typed.
    const asTyped = (v: unknown) => (typeof v === "number" ? String(v) : v);
    const values = Object.fromEntries([
      ...Object.entries(positional).map(([k, v]) => [k, Array.isArray(v) ? v.map(asTyped) : asTyped(v)]),
      ...Object.keys(spec.flags ?? {}).map((k) => [k, asTyped(options[k])]),
    ]);
    const parsed = await validate(usage, spec, values);
    if (!parsed.ok) return run(async () => parsed);
    return handler(parsed.value as InputOf<A, F>);
  });
};

const cliInput = {
  define: <A extends Args, F extends Flags>(spec: {
    readonly usage?: string;
    readonly args?: A;
    readonly flags?: F;
  }): Spec<A, F> => ({ usage: spec.usage, args: spec.args, flags: spec.flags, handle: (fn) => fn }),
  command: <U extends string, A extends Args, F extends Flags>(
    cli: CAC,
    usage: U,
    description: string,
    spec: Spec<A, F> & MatchesUsage<U, A>,
    handler: (input: InputOf<A, F>) => Promise<unknown>,
  ): void => register(cli, usage, description, spec, handler),
};

export { cliInput };
