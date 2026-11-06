import { appRouter } from "~/server/api/root";
import type { Context } from "~/server/api/trpc";

type Persona = { role: "member" | "admin" };

export const contextFor = async (persona: Persona): Promise<Context> => ({ session: { role: persona.role } });

export const callerFixture = async (persona: Persona) => appRouter.createCaller(await contextFor(persona));
const ctx = { session: null } satisfies Partial<Context>;
export const anon = ctx as Context;
