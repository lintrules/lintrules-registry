import { env } from "../../env";
import { localBlobStore } from "./local-blob-store";
import { vercelBlobStore } from "./vercel-blob-store";

// Content-addressed: a key names its bytes, so a key that exists never needs writing again.
export const blobStore = env.BLOB_READ_WRITE_TOKEN ? vercelBlobStore(env.BLOB_READ_WRITE_TOKEN) : localBlobStore(env.LINTRULES_BLOB_DIR);
