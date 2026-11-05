import { confirm, isCancel } from "@clack/prompts";
import { out } from "./out.js";

const interactive = (): boolean => process.stdin.isTTY === true && out.isTty();
const answered = <T>(value: T | symbol): T | null => (isCancel(value) ? null : (value as Exclude<T | symbol, symbol>));

// Every question returns null when nobody can answer it (no TTY) or the person cancels;
// the caller decides what null means, usually "pass the flag".
const prompt = {
  interactive,
  confirm: async (message: string, initial: boolean): Promise<boolean | null> =>
    interactive() ? answered<boolean>(await confirm({ message, initialValue: initial })) : null,
};

export { prompt };
