import { errnoOf, isCliError, whyOf, type CliError } from "../errors/cli-error.js";
import { env } from "../system/env.js";

type Stream = NodeJS.WriteStream;
type Opts = { readonly indent?: number };

const isTty = (): boolean => process.stdout.isTTY === true;

// A reader that stops early (`lintrules list | head -1`) closes the pipe; that is not a failure.
for (const stream of [process.stdout, process.stderr])
  stream.on("error", (e) => {
    if (errnoOf(e) === "EPIPE") stream.destroy();
  });

const colorOn = (stream: Stream): boolean => {
  const e = env();
  if (e.NO_COLOR !== undefined) return false;
  if (e.FORCE_COLOR !== undefined && e.FORCE_COLOR !== "0") return true;
  return stream.isTTY === true && e.TERM !== "dumb";
};

const SGR = { bold: [1, 22], dim: [2, 22], red: [31, 39], green: [32, 39], yellow: [33, 39], cyan: [36, 39] } as const;
const paint = (stream: Stream, style: keyof typeof SGR, text: string) =>
  colorOn(stream) ? `\x1b[${SGR[style][0]}m${text}\x1b[${SGR[style][1]}m` : text;
const pad = (opts: Opts | undefined, base: number) => " ".repeat(base + 2 * (opts?.indent ?? 0));
const line = (stream: Stream, text: string) => void stream.write(`${text}\n`);

const detailLines = (stream: Stream, e: CliError, indent: string): string[] => {
  const why = whyOf(e);
  const label = (name: string) => (isTty() ? paint(stream, "dim", `${name}:`) : `${name}:`);
  const fix = isTty() ? `${paint(stream, "cyan", "→")} ${e.remedy}` : `fix: ${e.remedy}`;
  const debug =
    env().LINTRULES_DEBUG && e.cause instanceof Error && e.cause.stack
      ? e.cause.stack.split("\n").map((l) => `${indent}${paint(stream, "dim", l)}`)
      : [];
  return [
    ...(why ? [`${indent}${label("cause")} ${why}`] : []),
    ...(e.path ? [`${indent}${label("path")}  ${e.path}`] : []),
    `${indent}${fix}`,
    ...debug,
  ];
};

const problem = (level: "warn" | "error", subject: string | CliError, opts?: Opts) => {
  const stream = process.stderr;
  const what = isCliError(subject) ? subject.what : subject;
  const head = isTty()
    ? `${pad(opts, 2)}${level === "error" ? paint(stream, "red", `✗ ${what}`) : paint(stream, "yellow", `⚠ ${what}`)}`
    : `${pad(opts, 0)}${level === "error" ? "error" : "warning"}: ${what}`;
  line(stream, head);
  if (isCliError(subject)) for (const l of detailLines(stream, subject, pad(opts, isTty() ? 4 : 2))) line(stream, l);
};

// The only writer to the terminal. A person at a TTY gets symbols and colour; agents and pipes get
// flat prefixed lines they can parse.
const out = {
  isTty,
  heading: (text: string) => {
    if (!isTty()) return line(process.stdout, text);
    line(process.stdout, "");
    line(process.stdout, `  ${paint(process.stdout, "bold", text)}`);
    line(process.stdout, "");
  },
  success: (text: string, opts?: Opts) =>
    line(process.stdout, isTty() ? `${pad(opts, 2)}${paint(process.stdout, "green", "✓")} ${text}` : `${pad(opts, 0)}ok: ${text}`),
  info: (text: string, opts?: Opts) => line(process.stdout, `${pad(opts, isTty() ? 2 : 0)}${text}`),
  step: (text: string, opts?: Opts) => line(process.stdout, `${pad(opts, isTty() ? 2 : 0)}${paint(process.stdout, "dim", text)}`),
  hint: (text: string, opts?: Opts) =>
    line(process.stdout, isTty() ? `${pad(opts, 2)}${paint(process.stdout, "cyan", "→")} ${text}` : `${pad(opts, 0)}hint: ${text}`),
  task: async <T>(text: string, work: () => T | Promise<T>, opts?: Opts): Promise<T> => {
    if (!isTty()) return work();
    process.stdout.write(`${pad(opts, 2)}${paint(process.stdout, "dim", `◌ ${text}…`)}`);
    const result = await work();
    process.stdout.write("\r\x1b[2K");
    return result;
  },
  warn: (subject: string | CliError, opts?: Opts) => problem("warn", subject, opts),
  error: (subject: string | CliError, opts?: Opts) => problem("error", subject, opts),
  data: (text: string) => line(process.stdout, text.endsWith("\n") ? text.slice(0, -1) : text),
  blank: () => line(process.stdout, ""),
};

export { out };
