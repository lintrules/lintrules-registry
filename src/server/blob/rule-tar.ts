import { appError, type AppError } from "../result/app-error";
import { err, ok, type Result } from "../result/result";

type RuleFile = { readonly path: string; readonly content: string };

// A plain ustar archive with every header field fixed (mode 0644, uid 0, mtime 0, sorted paths), so
// the same files always pack to the same bytes and the same content hash.
const BLOCK = 512;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const octal = (value: number, width: number) => `${value.toString(8).padStart(width - 1, "0")}\0`;

const splitPath = (path: string): { name: string; prefix: string } | null => {
  if (encoder.encode(path).length <= 100) return { name: path, prefix: "" };
  const cuts = [...path.matchAll(/\//g)].map((m) => m.index);
  const cut = cuts.find((i) => encoder.encode(path.slice(0, i)).length <= 155 && encoder.encode(path.slice(i + 1)).length <= 100);
  return cut === undefined ? null : { name: path.slice(cut + 1), prefix: path.slice(0, cut) };
};

const header = (name: string, prefix: string, size: number) => {
  const block = new Uint8Array(BLOCK);
  const write = (offset: number, text: string) => block.set(encoder.encode(text), offset);
  write(0, name);
  write(100, octal(0o644, 8));
  write(108, octal(0, 8));
  write(116, octal(0, 8));
  write(124, octal(size, 12));
  write(136, octal(0, 12));
  write(148, " ".repeat(8));
  write(156, "0");
  write(257, "ustar\0");
  write(263, "00");
  write(345, prefix);
  write(148, `${block.reduce((sum, byte) => sum + byte, 0).toString(8).padStart(6, "0")}\0 `);
  return block;
};

const concat = (parts: readonly Uint8Array[]) => {
  const total = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((offset, p) => {
    total.set(p, offset);
    return offset + p.length;
  }, 0);
  return total;
};

export const packRuleTar = (files: readonly RuleFile[]): Result<Uint8Array, AppError> => {
  const sorted = [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const tooLong = sorted.find((f) => splitPath(f.path) === null);
  if (tooLong) return err(appError("ValidationError", `the rule file path is too long to store: ${tooLong.path}`));
  const entries = sorted.flatMap((f) => {
    const { name, prefix } = splitPath(f.path)!;
    const body = encoder.encode(f.content);
    const padded = new Uint8Array(Math.ceil(body.length / BLOCK) * BLOCK);
    padded.set(body);
    return [header(name, prefix, body.length), padded];
  });
  return ok(concat([...entries, new Uint8Array(BLOCK * 2)]));
};

const text = (bytes: Uint8Array, from: number, length: number) => {
  const field = bytes.subarray(from, from + length);
  const end = field.indexOf(0);
  return decoder.decode(end === -1 ? field : field.subarray(0, end));
};

const corrupt = (why: string) => err(appError("Internal", `the stored rule archive is corrupt: ${why}`));

const readEntries = (tar: Uint8Array, offset: number, found: readonly RuleFile[]): Result<readonly RuleFile[], AppError> => {
  if (offset + BLOCK > tar.length) return corrupt("it ends without its closing blocks");
  const block = tar.subarray(offset, offset + BLOCK);
  if (block.every((byte) => byte === 0)) return ok(found);
  const stored = parseInt(text(block, 148, 8).trim(), 8);
  const blank = new Uint8Array(block);
  blank.set(encoder.encode(" ".repeat(8)), 148);
  if (blank.reduce((sum, byte) => sum + byte, 0) !== stored) return corrupt("a header checksum does not match");
  const size = parseInt(text(block, 124, 12).trim(), 8);
  const start = offset + BLOCK;
  if (!Number.isSafeInteger(size) || start + size > tar.length) return corrupt("an entry runs past the end");
  const prefix = text(block, 345, 155);
  const path = prefix ? `${prefix}/${text(block, 0, 100)}` : text(block, 0, 100);
  const content = decoder.decode(tar.subarray(start, start + size));
  return readEntries(tar, start + Math.ceil(size / BLOCK) * BLOCK, [...found, { path, content }]);
};

export const unpackRuleTar = (tar: Uint8Array): Result<readonly RuleFile[], AppError> => readEntries(tar, 0, []);
