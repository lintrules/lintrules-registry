import type { NextConfig } from "next";

// Next's inline bootstrap and theme scripts need 'unsafe-inline'; nothing loads from another origin.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://avatars.githubusercontent.com",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const config: NextConfig = {
  reactStrictMode: true,
  // deploy.yml passes the commit; src/env.ts reads it and /api/health reports it.
  env: { LINTRULES_COMMIT_SHA: process.env.LINTRULES_COMMIT_SHA ?? "local" },
  // The validator is imported at runtime, so tracing cannot see it. On Vercel builds
  // scripts/vendor-validator.mjs makes it a self-contained folder, shipped with the CLI route.
  outputFileTracingIncludes: { "/api/cli/**/*": ["./node_modules/@lintrules/validator/**/*"] },
  headers: async () => (process.env.NODE_ENV === "production" ? [{ source: "/:path*", headers: SECURITY_HEADERS }] : []),
};

export default config;
