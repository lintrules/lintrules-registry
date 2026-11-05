import { afterEach, beforeEach, vi } from "vitest";

// Silences both streams and returns what each received; set tty to test a person at a terminal.
export const capture = (opts: { tty?: boolean } = {}) => {
  const saved = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
  beforeEach(() => {
    vi.stubEnv("NO_COLOR", "1");
    Object.defineProperty(process.stdout, "isTTY", { value: opts.tty ?? false, configurable: true });
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    process.exitCode = undefined;
  });
  afterEach(() => {
    if (saved) Object.defineProperty(process.stdout, "isTTY", saved);
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    process.exitCode = undefined;
  });
  const text = (stream: NodeJS.WriteStream) => vi.mocked(stream.write).mock.calls.map((c) => String(c[0])).join("");
  return { stdout: () => text(process.stdout), stderr: () => text(process.stderr) };
};
