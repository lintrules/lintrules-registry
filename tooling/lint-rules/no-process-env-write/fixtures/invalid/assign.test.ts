import { expect, it } from "vitest";
import { apiUrl } from "./config";

it("reads the api url", () => {
  process.env.API_URL = "https://api.test"; // expect
  process.env["API_KEY"] = undefined; // expect
  expect(apiUrl()).toBe("https://api.test");
});
