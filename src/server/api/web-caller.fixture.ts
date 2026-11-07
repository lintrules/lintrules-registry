import { webRouter } from "./routers/web";
import { createTRPCContext } from "./trpc";

// Page procedure tests call through the real context and middleware, never a hand-built ctx.
export const webCaller = () => webRouter.createCaller(createTRPCContext());
