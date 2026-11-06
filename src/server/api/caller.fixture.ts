import { cliRouter } from "./routers/cli";
import { createTRPCContext } from "./trpc";

// Procedure tests call through the real context and middleware, never a hand-built ctx.
export const cliCaller = () => cliRouter.createCaller(createTRPCContext());
