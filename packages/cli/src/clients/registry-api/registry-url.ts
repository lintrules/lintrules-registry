import { env } from "../../core/system/env.js";

const registryUrl = (): string => (env().LINTRULES_REGISTRY_URL ?? "https://lintrules.sh").replace(/\/+$/, "");

export { registryUrl };
