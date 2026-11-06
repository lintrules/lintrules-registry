import { it, vi } from "vitest";

it("formats lazily", async () => {
  vi.doMock(`../lib/format`, () => ({ format: (s: string) => s })); // expect
  const { render } = await import("./render");
  render("x");
});
