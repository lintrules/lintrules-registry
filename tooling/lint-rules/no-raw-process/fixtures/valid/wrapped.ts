declare const out: { info: (s: string) => void };
export const f = () => out.info(process.cwd());
export const platform = process.platform;
