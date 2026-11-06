import { expect, it, vi } from "vitest";
import { notify } from "./notify";

vi.mock("resend", () => ({ Resend: class { emails = { send: vi.fn(async () => ({ id: "e1" })) }; } }));
vi.mock("../server/db", () => ({ db: {} }));

it("sends the email", async () => {
  expect(await notify("a@example.com")).toBe("e1");
});
