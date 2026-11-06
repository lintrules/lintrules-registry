import superjson from "superjson";

const json = { "content-type": "application/json" };

// Replies in tRPC's real wire format, so tests run callRegistry end to end.
export const trpcResponse = {
  ok: (payload: unknown) => new Response(JSON.stringify({ result: { data: superjson.serialize(payload) } }), { status: 200, headers: json }),
  error: (httpStatus: number, code: string, appError: { _tag: string; message: string } | null = null) =>
    new Response(
      JSON.stringify({ error: superjson.serialize({ message: appError?.message ?? code, code: -32000, data: { code, httpStatus, appError } }) }),
      { status: httpStatus, headers: json },
    ),
};
