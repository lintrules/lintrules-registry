import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { webRouter } from "~/server/api/routers/web";
import { createTRPCContext } from "~/server/api/trpc";

// The site's own reads. Pages prefetch on the server, so the browser calls this only to refresh.
const handler = (req: Request) => fetchRequestHandler({ endpoint: "/api/trpc", req, router: webRouter, createContext: createTRPCContext });

export { handler as GET, handler as POST };
