import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { appError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";
import type { BlobStore } from "./blob-store-contract";

const failed = (what: string, cause: unknown) => appError("Internal", `the local blob store could not ${what}`, { cause, unavailable: true });

// Dev and CI keep blobs in a folder; a write lands under a temporary name and is renamed into place.
export const localBlobStore = (dir: string): BlobStore => {
  const pathOf = (key: string) => join(resolve(dir), key);
  return {
    exists: async (key) => ok((await fromPromise(access(pathOf(key)))).ok),
    write: async (key, bytes) => {
      const target = pathOf(key);
      const staged = `${target}.${randomUUID()}.partial`;
      const made = await fromPromise(mkdir(dirname(target), { recursive: true }));
      if (!made.ok) return err(failed(`create ${dirname(target)}`, made.error));
      const written = await fromPromise(writeFile(staged, bytes));
      if (!written.ok) return err(failed(`write ${key}`, written.error));
      const moved = await fromPromise(rename(staged, target));
      return moved.ok ? ok(undefined) : err(failed(`store ${key}`, moved.error));
    },
    read: async (key) => {
      const read = await fromPromise(readFile(pathOf(key)));
      if (read.ok) return ok(new Uint8Array(read.value));
      const code = typeof read.error === "object" && read.error !== null && "code" in read.error ? read.error.code : null;
      return code === "ENOENT" ? ok(null) : err(failed(`read ${key}`, read.error));
    },
  };
};
