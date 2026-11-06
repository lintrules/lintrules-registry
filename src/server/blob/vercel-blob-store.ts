import { get, head, put } from "@vercel/blob";
import { appError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";
import type { BlobStore } from "./blob-store-contract";

const failed = (what: string, cause: unknown) => appError("Internal", `Vercel Blob could not ${what}`, { cause, unavailable: true });

export const vercelBlobStore = (token: string): BlobStore => ({
  exists: async (key) => {
    const found = await fromPromise(head(key, { token }));
    if (found.ok) return ok(true);
    return found.error instanceof Error && found.error.name === "BlobNotFoundError" ? ok(false) : err(failed(`check ${key}`, found.error));
  },
  write: async (key, bytes) => {
    const stored = await fromPromise(
      put(key, Buffer.from(bytes), { access: "public", token, addRandomSuffix: false, allowOverwrite: false, contentType: "application/x-tar" }),
    );
    return stored.ok ? ok(undefined) : err(failed(`store ${key}`, stored.error));
  },
  read: async (key) => {
    const found = await fromPromise(get(key, { access: "public", token }));
    if (!found.ok) return err(failed(`read ${key}`, found.error));
    if (found.value === null) return ok(null);
    const body = await fromPromise(new Response(found.value.stream).arrayBuffer());
    return body.ok ? ok(new Uint8Array(body.value)) : err(failed(`read ${key}`, body.error));
  },
});
