import { readFileSync } from "node:fs";

const specPath = process.argv[2] ?? new URL("./openapi.json", import.meta.url);
const spec = JSON.parse(readFileSync(specPath, "utf8"));

const untyped = [];
const walk = (schema, path) => {
  if (!schema || typeof schema !== "object") return;
  if (Object.keys(schema).length === 0) untyped.push(path);
  // @trpc/openapi writes a nullable enum as type [x, "null"] without null in the enum, and the
  // generated zod then rejects null. Use an explicit value such as "none" instead.
  if (Array.isArray(schema.type) && schema.type.includes("null") && Array.isArray(schema.enum) && !schema.enum.includes(null))
    untyped.push(`${path} (nullable enum; use an explicit value instead of null)`);
  if (schema.type === "object" && !schema.properties && !schema.additionalProperties)
    untyped.push(`${path} (object with no fields)`);
  for (const [key, value] of Object.entries(schema.properties ?? {}))
    walk(value, `${path}.${key}`);
  if (schema.items) walk(schema.items, `${path}[]`);
  for (const branch of [...(schema.oneOf ?? []), ...(schema.anyOf ?? [])])
    walk(branch, path);
};

for (const [route, ops] of Object.entries(spec.paths))
  for (const op of Object.values(ops))
    walk(
      op.responses?.["200"]?.content?.["application/json"]?.schema?.properties
        ?.result?.properties?.data,
      route.slice(1),
    );

if (untyped.length > 0) {
  console.error(
    `Untyped output fields in the contract. Add .output(schema) to these procedures:\n  ${[...new Set(untyped)].join("\n  ")}`,
  );
  process.exit(1);
}
console.log(`contract ok: ${Object.keys(spec.paths).length} procedures, every output field typed`);
