import { env } from "../src/env";
import { githubToken } from "../src/server/indexing/github-token";

// Proves the lintrules GitHub App's installation token reads a public repo outside the lintrules org,
// and prints the status and rate limit it got. It never prints the token. With no app configured it
// says so and exits 0, since indexing then reads GitHub anonymously.
const OUTSIDE_REPO = "vercel/next.js";
const token = await githubToken();
if (!token.ok) {
  console.error(`could not get an installation token: ${token.error.message}`);
  process.exitCode = 1;
} else if (token.value === null) {
  console.log("GITHUB_APP_* not set: indexing reads GitHub anonymously (60 requests an hour)");
} else {
  const res = await fetch(`${env.GITHUB_API_URL}/repos/${OUTSIDE_REPO}/contents/package.json`, {
    headers: { accept: "application/vnd.github+json", authorization: `token ${token.value}`, "user-agent": "lintrules-registry" },
  });
  const limit = res.headers.get("x-ratelimit-limit");
  console.log(`installation token: GET /repos/${OUTSIDE_REPO}/contents/package.json -> ${res.status}, x-ratelimit-limit ${limit}, remaining ${res.headers.get("x-ratelimit-remaining")}`);
  process.exitCode = res.status === 200 && Number(limit) >= 5000 ? 0 : 1;
}
