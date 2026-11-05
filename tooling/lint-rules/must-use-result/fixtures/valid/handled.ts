type Result = { readonly _resultBrand: true; readonly ok: boolean };
declare const save: () => Result;
declare const log: () => void;

export const f = () => {
  const r = save();
  if (!r.ok) return r;
  log();
  return save();
};
