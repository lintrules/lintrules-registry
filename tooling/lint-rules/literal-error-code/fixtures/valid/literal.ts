declare const cliErr: (tag: string, f: object) => object;
export const e = cliErr("Fs", { code: "lock.failed", what: "x", remedy: "y" });
export const other = { code: String(1) };
