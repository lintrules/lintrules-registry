// Turbopuffer creates a namespace on its first write and answers 404 until then: an empty index.
export const missingNamespace = (e: unknown) => typeof e === "object" && e !== null && "status" in e && e.status === 404;
