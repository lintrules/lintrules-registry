declare const fromPromise: <T>(p: Promise<T>) => Promise<{ ok: boolean }>;
export const f = (p: Promise<number>) => fromPromise(p);
export const catchAll = { catch: 1 };
