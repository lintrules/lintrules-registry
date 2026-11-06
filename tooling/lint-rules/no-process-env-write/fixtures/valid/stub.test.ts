import { afterEach, expect, it, vi } from "vitest";
import { apiUrl } from "./config";

afterEach(() => vi.unstubAllEnvs());

it("reads the api url", () => {
  vi.stubEnv("API_URL", "https://api.test");
  expect(apiUrl()).toBe("https://api.test");
});
