import { describe, expect, it } from "vitest";
import { migrationPlan } from "./vercel-migrate.mjs";

describe("vercel-migrate", () => {
  it("migrates staging and production builds", () => {
    expect(migrationPlan({ onVercel: true, vercelEnv: "preview", deploy: "staging" }).migrate).toBe(true);
    expect(migrationPlan({ onVercel: true, vercelEnv: "production", deploy: "production" }).migrate).toBe(true);
  });

  it("never migrates a preview or a local build", () => {
    expect(migrationPlan({ onVercel: true, vercelEnv: "preview", deploy: "preview" }).migrate).toBe(false);
    expect(migrationPlan({ onVercel: false }).migrate).toBe(false);
  });

  it("refuses a Vercel build that does not say what it deploys", () => {
    expect(() => migrationPlan({ onVercel: true, vercelEnv: "preview" })).toThrow(/LINTRULES_DEPLOY must be/);
  });

  it("refuses a staging label on a production build and the reverse", () => {
    expect(() => migrationPlan({ onVercel: true, vercelEnv: "production", deploy: "staging" })).toThrow(/disagree/);
    expect(() => migrationPlan({ onVercel: true, vercelEnv: "preview", deploy: "production" })).toThrow(/disagree/);
  });
});
