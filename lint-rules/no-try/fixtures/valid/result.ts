export const f = async (load: () => Promise<{ ok: boolean }>) => {
  const r = await load();
  return r.ok ? r : null;
};
