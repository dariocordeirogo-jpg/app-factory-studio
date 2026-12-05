const GITHUB_API = "https://api.github.com";

export interface GitHubRepoResult {
  owner: string;
  repo: string;
  url: string;
}

function headers(token: string, extra: Record<string, string> = {}): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    ...extra,
  };
}

async function githubFetch(path: string, token: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${GITHUB_API}${path}`, { ...init, headers: headers(token, (init.headers as Record<string, string>) ?? {}) });
  if (!response.ok) {
    let detail = "";
    try {
      const body = (await response.json()) as { message?: string };
      detail = body.message ?? "";
    } catch {
      detail = response.statusText;
    }
    throw new Error(`GitHub API ${response.status}: ${detail}`);
  }
  return response;
}

export async function getAuthenticatedUser(token: string): Promise<string> {
  const response = await githubFetch("/user", token);
  const body = (await response.json()) as { login?: string };
  if (!body.login) throw new Error("GitHub token has no login.");
  return body.login;
}

export async function createRepo(
  token: string,
  name: string,
  description: string,
  isPrivate: boolean,
): Promise<GitHubRepoResult> {
  const response = await githubFetch("/user/repos", token, {
    method: "POST",
    body: JSON.stringify({
      name,
      description: description.slice(0, 300),
      private: isPrivate,
      auto_init: false,
      has_issues: true,
    }),
  });
  const body = (await response.json()) as { full_name?: string; html_url?: string; owner?: { login?: string } };
  if (!body.full_name || !body.owner?.login) throw new Error("GitHub did not return the created repository.");
  return { owner: body.owner.login, repo: name, url: body.html_url ?? `https://github.com/${body.full_name}` };
}

export async function pushFiles(
  token: string,
  owner: string,
  repo: string,
  files: { path: string; content: string }[],
  commitMessage: string,
): Promise<string> {
  const tree: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];

  for (const file of files) {
    const blobResponse = await githubFetch(`/repos/${owner}/${repo}/git/blobs`, token, {
      method: "POST",
      body: JSON.stringify({ content: file.content, encoding: "utf-8" }),
    });
    const blob = (await blobResponse.json()) as { sha?: string };
    if (!blob.sha) throw new Error(`Failed to create blob for ${file.path}`);
    tree.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
  }

  const treeResponse = await githubFetch(`/repos/${owner}/${repo}/git/trees`, token, {
    method: "POST",
    body: JSON.stringify({ tree }),
  });
  const treeBody = (await treeResponse.json()) as { sha?: string };
  if (!treeBody.sha) throw new Error("Failed to create git tree.");

  const commitResponse = await githubFetch(`/repos/${owner}/${repo}/git/commits`, token, {
    method: "POST",
    body: JSON.stringify({ message: commitMessage, tree: treeBody.sha, parents: [] }),
  });
  const commit = (await commitResponse.json()) as { sha?: string };
  if (!commit.sha) throw new Error("Failed to create root commit.");

  await githubFetch(`/repos/${owner}/${repo}/git/refs`, token, {
    method: "POST",
    body: JSON.stringify({ ref: "refs/heads/main", sha: commit.sha }),
  });

  return commit.sha;
}
