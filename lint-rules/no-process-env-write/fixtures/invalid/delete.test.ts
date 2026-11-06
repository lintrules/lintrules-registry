import { afterEach, it } from "vitest";

afterEach(() => {
  delete process.env.API_URL; // expect
  Object.assign(process.env, { NODE_ENV: "test" }); // expect
  process.env.RETRIES += "1"; // expect
});

it("noop", () => {});
