import { describe, expect, it } from "vitest";
import { capture } from "../../_test/capture.js";
import { cliErr } from "../errors/cli-error.js";
import { out } from "./out.js";

const failure = cliErr("Fs", { code: "lock.read_failed", what: "could not read lintrules.lock", why: "EACCES", path: "/p/lintrules.lock", remedy: "check permissions" });

describe("out for agents and pipes", () => {
  const io = capture({ tty: false });

  it("prints flat prefixed lines an agent can parse", () => {
    out.success("installed no-em-dash");
    out.hint("review lint-rules/");
    out.error(failure);
    expect(io.stdout()).toBe("ok: installed no-em-dash\nhint: review lint-rules/\n");
    expect(io.stderr()).toBe("error: could not read lintrules.lock\n  cause: EACCES\n  path:  /p/lintrules.lock\n  fix: check permissions\n");
  });

  it("prints data verbatim for piping", () => {
    out.data('[{"id":"x"}]\n');
    expect(io.stdout()).toBe('[{"id":"x"}]\n');
  });
});

describe("out for a person at a terminal", () => {
  const io = capture({ tty: true });

  it("uses symbols and indentation instead of prefixes", () => {
    out.success("installed no-em-dash");
    out.warn("files changed");
    expect(io.stdout()).toBe("  ✓ installed no-em-dash\n");
    expect(io.stderr()).toBe("  ⚠ files changed\n");
  });

  it("writes no colour codes when NO_COLOR is set", () => {
    out.error(failure);
    expect(io.stderr()).not.toContain("\x1b[");
    expect(io.stderr()).toContain("→ check permissions");
  });
});
