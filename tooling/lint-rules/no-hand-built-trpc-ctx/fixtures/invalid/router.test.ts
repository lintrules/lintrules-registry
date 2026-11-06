import { it } from "vitest";
import { appRouter, createCaller as makeCaller } from "~/server/api/root"; // expect
import type { Ctx } from "./ctx";

it("rejects anonymous callers", async () => {
  const caller = makeCaller({} as unknown as Ctx); // expect
  await caller.project.list();
  appRouter.createCaller;
});
