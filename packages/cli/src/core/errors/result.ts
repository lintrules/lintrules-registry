type Ok<T> = { readonly _resultBrand: true; readonly ok: true; readonly value: T };
type Err<E> = { readonly _resultBrand: true; readonly ok: false; readonly error: E };
type Result<T, E = unknown> = Ok<T> | Err<E>;

const ok = <T>(value: T): Ok<T> => ({ _resultBrand: true, ok: true, value });
const err = <E>(error: E): Err<E> => ({ _resultBrand: true, ok: false, error });

const fromPromise = async <T>(promise: Promise<T>): Promise<Result<T, unknown>> => {
  try {
    return ok(await promise);
  } catch (e) {
    return err(e);
  }
};

const fromSync = <T>(fn: () => T): Result<T, unknown> => {
  try {
    return ok(fn());
  } catch (e) {
    return err(e);
  }
};

const mapErr = <T, E, F>(r: Result<T, E>, f: (e: E) => F): Result<T, F> => (r.ok ? r : err(f(r.error)));

export { ok, err, fromPromise, fromSync, mapErr };
export type { Result };
