import { expect, it } from "vitest";
import { db } from "~/server/db";

it("lists a seeded project", async () => {
  await db.project.create({ data: { id: "p1", name: "Demo" }, select: { id: true } });
  expect(await db.project.count()).toBe(1);
});
