import { expect, it, vi } from "vitest";
import { createProject } from "./project";

vi.mock("~/server/api/permissions", () => ({ canWrite: () => true })); // expect
vi.mock("./slug", () => ({ slugify: () => "demo" })); // expect

it("creates a project", async () => {
  expect(await createProject("Demo")).toMatchObject({ slug: "demo" });
});
