import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { cliRouter } from "~/server/api/routers/cli";
import { createTRPCContext } from "~/server/api/trpc";

const ENDPOINT = "/api/cli/trpc";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: ENDPOINT,
    req,
    router: cliRouter,
    // The CLI POSTs every call: one request shape, no URL length limit.
    allowMethodOverride: true,
    allowBatching: false,
    createContext: createTRPCContext,
  });

export { handler as GET, handler as POST };
