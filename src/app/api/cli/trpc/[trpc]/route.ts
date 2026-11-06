import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { z } from "zod";
import { cliRouter } from "~/server/api/routers/cli";
import { createTRPCContext } from "~/server/api/trpc";

const ENDPOINT = "/api/cli/trpc";
// Anonymous searches are the same for everyone, so the CDN keeps each one, keyed by its URL, for a
// minute and serves it stale while it refetches. Clients normalize the query to share the key. A
// partial answer from the Postgres fallback is kept only briefly, so search recovers with the index.
const SEARCH_CACHE = "public, s-maxage=60, stale-while-revalidate=600";
const PARTIAL_CACHE = "public, s-maxage=5";
const partialSchema = z.object({ result: z.object({ data: z.object({ partial: z.literal(true) }) }) });

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: ENDPOINT,
    req,
    router: cliRouter,
    // The CLI POSTs every call except searches: one request shape, no URL length limit.
    allowMethodOverride: true,
    allowBatching: false,
    createContext: createTRPCContext,
    responseMeta: ({ paths, type, errors, data: responses }) =>
      req.method === "GET" && type === "query" && errors.length === 0 && paths?.length === 1 && paths[0] === "searchRules"
        ? { headers: new Headers([["cache-control", partialSchema.safeParse(responses[0]).success ? PARTIAL_CACHE : SEARCH_CACHE]]) }
        : {},
  });

export { handler as GET, handler as POST };
