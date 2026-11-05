declare const cliErr: (tag: string, f: object) => object;
const area = "lock";
export const e = cliErr("Fs", { code: `${area}.failed`, what: "x", remedy: "y" }); // expect
