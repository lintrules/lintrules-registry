import { changeGardener } from "./change-gardener";

// usage: doppler run --project lintrules --config prd -- pnpm exec tsx scripts/unverify-gardener.ts --login some-owner --note "why it was revoked"
process.exitCode = await changeGardener(false);
