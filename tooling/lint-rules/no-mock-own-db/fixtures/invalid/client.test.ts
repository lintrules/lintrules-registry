import { expect, it, vi } from "vitest";
import { countUsers } from "./users";

vi.mock("~/server/db", () => ({ db: { user: { count: vi.fn(async () => 3) } } })); // expect
vi.mock("@prisma/client"); // expect

it("counts users", async () => {
  expect(await countUsers()).toBe(3);
});
