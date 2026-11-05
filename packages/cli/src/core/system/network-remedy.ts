type Failure = { readonly kind: "dns" | "refused" | "timeout" | "tls" | "network"; readonly host: string };

const networkRemedy = (f: Failure): string =>
  f.kind === "timeout"
    ? `${f.host} did not answer in time; check your connection and retry`
    : f.kind === "dns" || f.kind === "refused"
      ? `check that ${f.host} is reachable, or set LINTRULES_REGISTRY_URL to the registry you use`
      : "check your connection, proxy and TLS settings, then retry";

export { networkRemedy };
