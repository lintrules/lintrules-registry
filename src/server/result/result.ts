type Ok<T> = { readonly _resultBrand: true; readonly ok: true; readonly value: T };
type Err<E> = { readonly _resultBrand: true; readonly ok: false; readonly error: E };
type Result<T, E = unknown> = Ok<T> | Err<E>;

const ok = <T>(value: T): Ok<T> => ({ _resultBrand: true, ok: true, value });
const err = <E>(error: E): Err<E> => ({ _resultBrand: true, ok: false, error });

export { ok, err };
export type { Result };
