import { inject } from "vitest";
import { pushRepo, type Push } from "./fixture-repos";

// Pushes a commit to the git fixture server and plants it through the registry's indexRule, as
// `lintrules add` does for a commit it has not seen. Returns the commit's sha.
export const plantRepo = async (owner: string, repo: string, push: Push) => {
  const sha = await pushRepo(inject("githubApiUrl"), owner, repo, push);
  const res = await fetch(`${inject("registryUrl")}/api/cli/trpc/indexRule`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ json: { owner, repo, sha } }),
  });
  if (!res.ok) throw new Error(`indexRule refused ${owner}/${repo}@${sha.slice(0, 7)}: ${await res.text()}`);
  return sha;
};
