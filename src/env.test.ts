import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const DEPLOY_VARIABLES = [
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "BLOB_READ_WRITE_TOKEN",
  "TURBOPUFFER_API_KEY",
  "TURBOPUFFER_REGION",
  "TURBOPUFFER_NAMESPACE",
  "CRON_SECRET",
  "GITHUB_APP_ID",
  "GITHUB_APP_PRIVATE_KEY",
  "GITHUB_APP_INSTALLATION_ID",
  "NEXT_PUBLIC_SITE_URL",
] as const;

const FULL = {
  DATABASE_URL: "postgresql://u:p@db.example/lintrules",
  DATABASE_URL_UNPOOLED: "postgresql://u:p@db.example/lintrules",
  BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test",
  TURBOPUFFER_API_KEY: "tpuf_test",
  TURBOPUFFER_REGION: "aws-us-east-1",
  TURBOPUFFER_NAMESPACE: "rules-staging",
  CRON_SECRET: "cron-test",
  GITHUB_APP_ID: "1",
  GITHUB_APP_PRIVATE_KEY: "pem",
  GITHUB_APP_INSTALLATION_ID: "2",
  NEXT_PUBLIC_SITE_URL: "https://staging.lintrules.sh",
} satisfies Record<(typeof DEPLOY_VARIABLES)[number], string>;

// src/env.ts parses process.env once, when it is first imported.
const loadEnv = async (vars: Record<string, string>) => {
  vi.resetModules();
  for (const name of [...DEPLOY_VARIABLES, "LINTRULES_DEPLOY", "LINTRULES_BLOB_DIR", "VERCEL_ENV", "VERCEL"]) vi.stubEnv(name, "");
  for (const [name, value] of Object.entries(vars)) vi.stubEnv(name, value);
  return import("./env").then(
    (m) => ({ ok: true as const, env: m.env }),
    (e: unknown) => ({ ok: false as const, missing: e instanceof z.ZodError ? e.issues.map((i) => i.path.join(".")) : [String(e)] }),
  );
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("src/env.ts", () => {
  it.each(DEPLOY_VARIABLES)("fails a staging build missing %s, naming it", async (name) => {
    const rest = Object.fromEntries(Object.entries(FULL).filter(([k]) => k !== name));
    expect(await loadEnv({ ...rest, LINTRULES_DEPLOY: "staging" })).toEqual({ ok: false, missing: [name] });
  });

  it("fails a production function missing every service, naming each", async () => {
    const loaded = await loadEnv({ VERCEL_ENV: "production" });
    expect(loaded.ok ? [] : [...loaded.missing].sort()).toEqual([...DEPLOY_VARIABLES].sort());
  });

  it("loads staging and production with every variable set", async () => {
    expect(await loadEnv({ ...FULL, LINTRULES_DEPLOY: "staging" })).toMatchObject({ ok: true });
    expect(await loadEnv({ ...FULL, VERCEL_ENV: "production" })).toMatchObject({ ok: true });
  });

  it("lets dev and previews fall back to the local database and a blob folder", async () => {
    expect(await loadEnv({})).toMatchObject({ ok: true, env: { DATABASE_URL: expect.stringContaining("localhost:5433"), LINTRULES_BLOB_DIR: ".blob-store" } });
    const preview = await loadEnv({ VERCEL: "1", VERCEL_ENV: "preview", LINTRULES_DEPLOY: "preview" });
    expect(preview).toMatchObject({ ok: true, env: { LINTRULES_BLOB_DIR: expect.stringContaining("lintrules-blobs") } });
  });
});
