import { err, ok, type Result } from "./result";

const parseJson = (text: string): Result<unknown, unknown> => {
  try {
    return ok(JSON.parse(text) as unknown);
  } catch (e) {
    return err(e);
  }
};

export { parseJson };
