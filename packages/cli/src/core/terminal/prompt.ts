import { confirm, isCancel } from "@clack/prompts";
import { out } from "./out.js";

const interactive = (): boolean => process.stdin.isTTY === true && out.isTty();

// Every question returns null when nobody can answer it (no TTY) or the person cancels;
// the caller decides what null means, usually "pass the flag".
const prompt = {
  interactive,
  confirm: async (message: string, initial: boolean): Promise<boolean | null> => {
    if (!interactive()) return null;
    const answer = await confirm({ message, initialValue: initial });
    return isCancel(answer) ? null : answer;
  },
};

export { prompt };
