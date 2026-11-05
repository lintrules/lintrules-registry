import { fromSync, type Result } from "../errors/result.js";

const parseJson = (text: string): Result<unknown, unknown> => fromSync(() => JSON.parse(text) as unknown);

export { parseJson };
