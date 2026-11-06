import { it, vi } from "vitest";

it("loads lazily", async () => {
  vi.doMock("../../db.ts", () => ({ db: {} })); // expect
  vi.doMock(`@prisma/client/sql`, () => ({})); // expect
  await import("./project");
});
