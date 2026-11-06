import { randomBytes } from "node:crypto";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";
import { missingNamespace } from "./missing-namespace";
import { searchNamespace } from "./turbopuffer";

const TEST_PREFIX = "rules-test-";

// A namespace of one run's own, `rules-test-<run id>`, for dev, CI and tests. It can never name
// rules-staging or rules-prod. `drop` deletes it and everything in it; run it on pass or fail.
export const testNamespace = (runId: string = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`) => {
  const name = runId.startsWith(TEST_PREFIX) ? runId : `${TEST_PREFIX}${runId}`;
  const ns = searchNamespace(name);
  if (!ns) return err("TURBOPUFFER_API_KEY and TURBOPUFFER_REGION are not set" as const);
  return ok({
    name,
    ns,
    drop: async () => {
      const dropped = await fromPromise(ns.deleteAll());
      return dropped.ok || missingNamespace(dropped.error);
    },
  });
};
