import { expect, it, vi } from "vitest";
import * as clock from "./clock";
import { greeting } from "./greeting";

it("greets by time of day", () => {
  vi.spyOn(clock, "hour").mockReturnValue(9);
  const path = "./clock";
  vi.mock(path);
  expect(greeting()).toBe("Good morning");
});
