export const f = (p: Promise<number>) => p.catch(() => 0); // expect
