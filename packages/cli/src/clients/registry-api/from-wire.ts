import { field } from "../../core/json/json-field.js";

// Reads tRPC's superjson envelope { json, meta }. Our outputs use null, not undefined, and dates
// travel as ISO strings, so the json half is the value.
const fromWire = (envelope: unknown): unknown => field(envelope, "json");

export { fromWire };
