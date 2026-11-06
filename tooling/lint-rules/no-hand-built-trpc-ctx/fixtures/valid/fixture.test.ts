import { expect, it } from "vitest";
import { callerFixture } from "~/server/api/caller.fixture";

it("lists projects for a member", async () => {
  const caller = await callerFixture({ role: "member" });
  expect(await caller.project.list()).toEqual([]);
});
