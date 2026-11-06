import { changeGardener } from "./change-gardener";

// usage: doppler run --project lintrules --config prd -- pnpm exec tsx scripts/verify-gardener.ts --login lintrules --note "core team"
process.exitCode = await changeGardener(true);
