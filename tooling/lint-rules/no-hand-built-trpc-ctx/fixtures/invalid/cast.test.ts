import { expect, it } from "vitest";
import { createCaller } from "~/server/api/root"; // expect
import type { createTRPCContext } from "~/server/api/trpc";

type Ctx = Awaited<ReturnType<typeof createTRPCContext>>; // expect

it("lists projects", async () => {
  const caller = createCaller({ session: { role: "admin" } } as unknown as Ctx); // expect
  expect(await caller.project.list()).toEqual([]);
});
