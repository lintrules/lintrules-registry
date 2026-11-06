import { expect, it, vi } from "vitest";
import { charge } from "./billing";

vi.mock("stripe", () => ({ default: class { charges = { create: vi.fn(async () => ({ id: "ch_1" })) }; } }));

it("charges the card", async () => {
  expect(await charge(100)).toBe("ch_1");
});
