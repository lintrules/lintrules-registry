export const f = async (load: () => Promise<string>) => {
  try { // expect
    return await load();
  } catch {
    return null;
  }
};
