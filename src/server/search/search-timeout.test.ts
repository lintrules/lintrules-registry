import { randomBytes } from "node:crypto";
import { createServer, type Socket } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Turbopuffer that accepts connections and never answers: search must give up at 400 ms and answer
// from Postgres. The env is stubbed before the server modules load, since env.ts reads it once.
describe.runIf(process.env.RUN_DB)("search when the index hangs", () => {
  const sockets: Socket[] = [];
  const blackhole = createServer((s) => void sockets.push(s));
  const owner = `test-${randomBytes(4).toString("hex")}`;

  beforeAll(async () => {
    await new Promise<void>((r) => blackhole.listen(0, "127.0.0.1", r));
    const address = blackhole.address();
    vi.stubEnv("TURBOPUFFER_API_KEY", "tpuf_unused");
    vi.stubEnv("TURBOPUFFER_BASE_URL", `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`);
    vi.stubEnv("TURBOPUFFER_NAMESPACE", "rules-test-blackhole");
    const { db } = await import("../db");
    const { plantGarden } = await import("./search-garden.fixture");
    expect(await plantGarden(db, owner)).toBeNull();
  });
  afterAll(() => {
    for (const s of sockets) s.destroy();
    blackhole.close();
    vi.unstubAllEnvs();
  });

  it("falls back to Postgres within the 400 ms budget and says results may be partial", async () => {
    const { db } = await import("../db");
    const { searchRules } = await import("./search-rules");
    const { searchNamespace } = await import("./turbopuffer");
    const started = performance.now();
    const found = await searchRules(db, searchNamespace(), { q: "em dash", limit: 20, owner });
    const took = performance.now() - started;
    expect(found).toMatchObject({ ok: true, value: { source: "database", partial: true } });
    expect(found.ok && found.value.results[0]?.name).toBe("no-em-dash");
    expect(sockets.length).toBeGreaterThan(0);
    expect(took).toBeGreaterThanOrEqual(400);
    expect(took).toBeLessThan(1500);
  });
});
