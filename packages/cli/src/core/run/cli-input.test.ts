import { cac } from "cac";
import { describe, expect, it, vi } from "vitest";
import { capture } from "../../_test/capture.js";
import { cliInput } from "./cli-input.js";

const spec = cliInput.define({
  usage: "lintrules add <ref>...",
  args: { refs: (z) => z.array(z.string().min(1)).min(1) },
  flags: { yes: { flag: "--yes", help: "install without asking", schema: (z) => z.boolean().default(false) } },
});

const parse = async (argv: string[]) => {
  const handler = vi.fn(async (_input: { refs: string[]; yes: boolean }) => undefined);
  const cli = cac("lintrules");
  cliInput.command(cli, "add [...refs]", "Install", spec, handler);
  cli.parse(["node", "lintrules", ...argv], { run: false });
  await cli.runMatchedCommand();
  return handler;
};

describe("cliInput", () => {
  const io = capture();

  it("hands the handler typed, defaulted input", async () => {
    const handler = await parse(["add", "a/b", "c/d"]);
    expect(handler).toHaveBeenCalledWith({ refs: ["a/b", "c/d"], yes: false });
  });

  it("turns missing input into a usage error with exit code 2", async () => {
    const handler = await parse(["add"]);
    await vi.waitFor(() => expect(process.exitCode).toBe(2));
    expect(handler).not.toHaveBeenCalled();
    expect(io.stderr()).toBe("error: missing <...refs>\n  fix: usage: lintrules add <ref>...\n");
  });

  it("keeps numeric-looking values as the person typed them", async () => {
    const handler = await parse(["add", "123"]);
    expect(handler).toHaveBeenCalledWith({ refs: ["123"], yes: false });
  });
});
