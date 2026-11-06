import { beforeEach, expect, it } from "vitest";
import { db } from "~/server/db";
import { listProjects } from "./projects";

beforeEach(async () => {
  await db.project.create({ data: { id: "p1", name: "Demo" }, select: { id: true } });
});

it("lists seeded projects", async () => {
  expect(await listProjects()).toEqual([{ id: "p1", name: "Demo" }]);
});
