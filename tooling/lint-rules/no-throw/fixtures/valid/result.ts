export const f = (x: number) => (x < 0 ? { ok: false as const } : { ok: true as const, value: x });
