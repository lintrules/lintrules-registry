import { z } from "zod";
import { appError, type AppError } from "../result/app-error";
import { err, ok, type Result } from "../result/result";
import { githubGet } from "./github-get";

const repoSchema = z.object({ private: z.boolean(), default_branch: z.string() });
const SHA = /^[0-9a-f]{40}$/;

const notPublic = (owner: string, repo: string) =>
  appError("NotFound", `${owner}/${repo} is not a public GitHub repo.`, {
    fields: { remedy: ["check the owner and repo; the registry only lists rules from public repos"] },
  });

// The registry indexes public repos only: the app's token can also read the lintrules org's private
// repos, so visibility is checked rather than inferred from a successful read.
export const publicRepo = async (owner: string, repo: string): Promise<Result<{ defaultBranch: string }, AppError>> => {
  const res = await githubGet(`/repos/${owner}/${repo}`);
  if (!res.ok) return res;
  const meta = repoSchema.safeParse(res.value.body);
  if (res.value.status !== 200 || !meta.success || meta.data.private) return err(notPublic(owner, repo));
  return ok({ defaultBranch: meta.data.default_branch });
};

// The commit at the head of a public repo's default branch. Both calls go out at once.
export const headCommit = async (owner: string, repo: string): Promise<Result<string, AppError>> => {
  const [visible, head] = await Promise.all([publicRepo(owner, repo), githubGet(`/repos/${owner}/${repo}/commits/HEAD`, "application/vnd.github.sha")]);
  if (!visible.ok) return visible;
  if (!head.ok) return head;
  const sha = head.value.body;
  if (head.value.status === 409) return err(appError("NotFound", `${owner}/${repo} has no commits yet.`));
  return typeof sha === "string" && SHA.test(sha) ? ok(sha) : err(notPublic(owner, repo));
};
