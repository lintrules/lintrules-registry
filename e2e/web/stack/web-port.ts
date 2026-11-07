// The port the web suite's `next start` listens on, shared by the config and the global setup.
export const WEB_PORT = Number(process.env.WEB_E2E_PORT ?? 3461);
