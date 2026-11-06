import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { cliRouter } from "~/server/api/routers/cli";
import { createTRPCContext } from "~/server/api/trpc";

const ENDPOINT = "/api/cli/trpc";
// Anonymous searches are the same for everyone, so the CDN keeps each one, keyed by its URL, for a
// minute and serves it stale while it refetches. Clients normalize the query to share the key.
const SEARCH_CACHE = "public, s-maxage=60, stale-while-revalidate=600";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: ENDPOINT,
    req,
    router: cliRouter,
    // The CLI POSTs every call except searches: one request shape, no URL length limit.
    allowMethodOverride: true,
    allowBatching: false,
    createContext: createTRPCContext,
    responseMeta: ({ paths, type, errors }) =>
      req.method === "GET" && type === "query" && errors.length === 0 && paths?.length === 1 && paths[0] === "searchRules"
        ? { headers: new Headers([["cache-control", SEARCH_CACHE]]) }
        : {},
  });

export { handler as GET, handler as POST };
