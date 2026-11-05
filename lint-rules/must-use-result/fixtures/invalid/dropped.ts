type Result = { readonly _resultBrand: true; readonly ok: boolean };
declare const save: () => Result;
declare const saveAsync: () => Promise<Result>;

export const f = async () => {
  save(); // expect
  await saveAsync(); // expect
};
