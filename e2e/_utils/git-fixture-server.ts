import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    githubApiUrl: string;
  }
}

type Push = { files: { path: string; content: string }[]; symlinks?: { path: string; target: string }[]; private?: boolean };

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "fixture",
  GIT_AUTHOR_EMAIL: "fixture@lintrules.test",
  GIT_COMMITTER_NAME: "fixture",
  GIT_COMMITTER_EMAIL: "fixture@lintrules.test",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
};

const git = (repo: string, args: readonly string[], input?: string | Buffer, env: Record<string, string> = {}) => {
  const r = spawnSync("git", ["-C", repo, ...args], { input, env: { ...GIT_ENV, ...env }, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? Buffer.alloc(0), text: (r.stdout ?? "").toString().trim(), err: (r.stderr ?? "").toString() };
};

// Commits exactly the given tree on top of main with git plumbing, so no work tree, line-ending
// filter or OS symlink support is involved: a symlink is a blob with mode 120000, as git stores it.
const pushCommit = (repo: string, push: Push) => {
  if (!existsSync(repo)) {
    mkdirSync(repo, { recursive: true });
    if (!git(repo, ["init", "--bare", "--quiet", "--initial-branch=main"]).ok) throw new Error(`git init failed in ${repo}`);
  }
  writeFileSync(join(repo, "lintrules-visibility"), push.private ? "private" : "public");
  const blob = (content: string) => git(repo, ["hash-object", "-w", "--no-filters", "--stdin"], Buffer.from(content, "utf8")).text;
  const lines = [
    ...push.files.map((f) => `100644 ${blob(f.content)}\t${f.path}`),
    ...(push.symlinks ?? []).map((s) => `120000 ${blob(s.target)}\t${s.path}`),
  ];
  const index = join(repo, `index-${process.pid}-${Date.now()}`);
  const indexEnv = { GIT_INDEX_FILE: index };
  const staged = git(repo, ["update-index", "--add", "--index-info"], `${lines.join("\n")}\n`, indexEnv);
  const tree = git(repo, ["write-tree"], undefined, indexEnv);
  rmSync(index, { force: true });
  if (!staged.ok || !tree.ok) throw new Error(`could not build a tree: ${staged.err}${tree.err}`);
  const parent = git(repo, ["rev-parse", "--verify", "--quiet", "refs/heads/main"]);
  const commit = git(repo, ["commit-tree", tree.text, ...(parent.ok ? ["-p", parent.text] : []), "-m", "fixture commit"]);
  if (!commit.ok || !git(repo, ["update-ref", "refs/heads/main", commit.text]).ok) throw new Error(`could not commit: ${commit.err}`);
  return commit.text;
};

const send = (res: ServerResponse, status: number, body: unknown, type = "application/json") => {
  res.writeHead(status, { "content-type": type, "x-ratelimit-limit": "5000", "x-ratelimit-remaining": "4999" });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
};

const readBody = (req: IncomingMessage) =>
  new Promise<string>((resolveBody) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolveBody(Buffer.concat(chunks).toString("utf8")));
  });

const parseTree = (text: string) =>
  text
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [meta = "", path = ""] = line.split("\t");
      const [mode = "", type = "", sha = "", size = "-"] = meta.split(/\s+/);
      return { path, mode, type, sha, ...(size === "-" ? {} : { size: Number(size) }) };
    });

// Answers the part of the GitHub REST API the registry reads (repo, commits, git trees and blobs)
// from bare git repos under `root`, laid out as <owner>/<repo>.git. Tests push commits to it with
// POST /_fixture/repos/<owner>/<repo>, and GET /_fixture/requests lists every path it was asked for.
export const startGitFixtureServer = async (root: string) => {
  const requests: string[] = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://fixture");
    const path = decodeURIComponent(url.pathname);
    if (req.method === "GET" && path === "/_fixture/requests") return send(res, 200, requests);
    const push = /^\/_fixture\/repos\/([^/]+)\/([^/]+)$/.exec(path);
    if (req.method === "POST" && push) {
      const body = JSON.parse(await readBody(req)) as Push;
      try {
        return send(res, 201, { sha: pushCommit(join(root, push[1]!, `${push[2]!}.git`), body) });
      } catch (e) {
        return send(res, 500, { message: String(e) });
      }
    }
    requests.push(`${path}${url.search}`);
    const m = /^\/repos\/([^/]+)\/([^/]+)(\/.*)?$/.exec(path);
    const repo = m ? join(root, m[1]!, `${m[2]!}.git`) : null;
    if (!m || !repo || !existsSync(repo)) return send(res, 404, { message: "Not Found" });
    const rest = m[3] ?? "";
    if (rest === "") return send(res, 200, { name: m[2], private: readFileSync(join(repo, "lintrules-visibility"), "utf8") === "private", default_branch: "main" });
    const commits = /^\/commits\/(.+)$/.exec(rest);
    if (commits) {
      const ref = commits[1] === "HEAD" ? "refs/heads/main" : commits[1]!;
      const sha = git(repo, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
      if (!sha.ok) return send(res, 404, { message: "No commit found" });
      return req.headers.accept === "application/vnd.github.sha" ? send(res, 200, sha.text, "text/plain") : send(res, 200, { sha: sha.text });
    }
    const trees = /^\/git\/trees\/(.+)$/.exec(rest);
    if (trees) {
      const listed = git(repo, ["ls-tree", "-l", "--full-tree", ...(url.searchParams.has("recursive") ? ["-r", "-t"] : []), trees[1]!]);
      if (!listed.ok) return send(res, 404, { message: "Not Found" });
      return send(res, 200, { sha: trees[1], truncated: false, tree: parseTree(listed.text) });
    }
    const blobs = /^\/git\/blobs\/([0-9a-f]{40})$/.exec(rest);
    if (blobs) {
      const blob = git(repo, ["cat-file", "blob", blobs[1]!]);
      if (!blob.ok) return send(res, 404, { message: "Not Found" });
      return send(res, 200, { sha: blobs[1], size: blob.out.length, encoding: "base64", content: blob.out.toString("base64") });
    }
    return send(res, 404, { message: "Not Found" });
  });
  await new Promise<void>((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  if (typeof address !== "object" || !address) throw new Error("the git fixture server has no port");
  return { url: `http://127.0.0.1:${address.port}`, close: () => new Promise<void>((resolveClose) => server.close(() => resolveClose())) };
};

// As a vitest globalSetup: one fixture server for the run, its repos in a temporary folder.
export default async function setup(project: TestProject) {
  const root = mkdtempSync(join(tmpdir(), "lintrules-git-fixtures-"));
  const fixture = await startGitFixtureServer(root);
  project.provide("githubApiUrl", fixture.url);
  return async () => {
    await fixture.close();
    rmSync(root, { recursive: true, force: true });
  };
}
