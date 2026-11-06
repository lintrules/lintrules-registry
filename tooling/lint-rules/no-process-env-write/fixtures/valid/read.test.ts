import { expect, it } from "vitest";

it("runs in test mode", () => {
  const env = { ...process.env, EXTRA: "1" };
  env.EXTRA = "2";
  expect(process.env.NODE_ENV).toBe("test");
  expect(env.EXTRA).toBe("2");
});
