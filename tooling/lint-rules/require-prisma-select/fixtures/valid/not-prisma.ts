import { z } from "zod";

const set = new Map<string, number>();
export const counter = { update: (key: string) => set.set(key, (set.get(key) ?? 0) + 1) };
counter.update("visits");

export const schema = z.object({ name: z.string() });
export const ai = { create: (args: { model: string; data: string }) => args };
ai.create({ model: "gpt", data: "hello" });
