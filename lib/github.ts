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

/**
 * Returns the SHA of the branch head, or null when the branch does not exist
 * (404) or the repository is still completely empty (409).
 */
export interface GitHubRepoInfo {
  fullName: string;
  htmlUrl: string;
}

export async function getRepo(token: string, owner: string, repo: string): Promise<GitHubRepoInfo | null> {
  const response = await fetch(`${GITHUB_API}/repos/${owner}/${repo}`, { headers: headers(token) });
  if (response.status === 404) return null;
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
  const body = (await response.json()) as { full_name?: string; html_url?: string };
  if (!body.full_name) return null;
  return { fullName: body.full_name, htmlUrl: body.html_url ?? `https://github.com/${body.full_name}` };
}

/**
 * True when the repository has no commits yet (no branch or empty repo).
 */
export async function isRepoEmpty(token: string, owner: string, repo: string, branch = "main"): Promise<boolean> {
  return (await getHeadCommit(token, owner, repo, branch)) === null;
}

async function getHeadCommit(token: string, owner: string, repo: string, branch: string): Promise<string | null> {
  const response = await fetch(`${GITHUB_API}/repos/${owner}/${repo}/git/ref/heads/${branch}`, {
    headers: headers(token),
  });
  if (response.status === 404 || response.status === 409) return null;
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
  const body = (await response.json()) as { object?: { sha?: string } };
  return body.object?.sha ?? null;
}

/**
 * Seeds an empty repository with an initial commit via the Contents API.
 * The Git Data API refuses to create refs on a repository with no commits
 * (409 "Git Repository is empty"), so the first commit must come from here.
 * We seed with README.md, which the generated project always overwrites.
 */
async function seedEmptyRepo(token: string, owner: string, repo: string, branch: string): Promise<string> {
  const response = await githubFetch(`/repos/${owner}/${repo}/contents/README.md`, token, {
    method: "PUT",
    body: JSON.stringify({
      message: "Initialize repository",
      content: Buffer.from(`# ${repo}\n\nInitialized by App Factory Studio.\n`, "utf-8").toString("base64"),
      branch,
    }),
  });
  const body = (await response.json()) as { commit?: { sha?: string } };
  if (!body.commit?.sha) throw new Error("Failed to initialize empty repository.");
  return body.commit.sha;
}

export async function pushFiles(
  token: string,
  owner: string,
  repo: string,
  files: { path: string; content: string }[],
  commitMessage: string,
  branch = "main",
): Promise<string> {
  let head = await getHeadCommit(token, owner, repo, branch);
  if (!head) head = await seedEmptyRepo(token, owner, repo, branch);

  const headCommitResponse = await githubFetch(`/repos/${owner}/${repo}/git/commits/${head}`, token);
  const headCommit = (await headCommitResponse.json()) as { tree?: { sha?: string } };
  if (!headCommit.tree?.sha) throw new Error("Failed to read base tree.");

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
    body: JSON.stringify({ base_tree: headCommit.tree.sha, tree }),
  });
  const treeBody = (await treeResponse.json()) as { sha?: string };
  if (!treeBody.sha) throw new Error("Failed to create git tree.");

  const commitResponse = await githubFetch(`/repos/${owner}/${repo}/git/commits`, token, {
    method: "POST",
    body: JSON.stringify({ message: commitMessage, tree: treeBody.sha, parents: [head] }),
  });
  const commit = (await commitResponse.json()) as { sha?: string };
  if (!commit.sha) throw new Error("Failed to create commit.");

  const refExists = await getHeadCommit(token, owner, repo, branch);
  if (refExists) {
    await githubFetch(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, token, {
      method: "PATCH",
      body: JSON.stringify({ sha: commit.sha, force: true }),
    });
  } else {
    await githubFetch(`/repos/${owner}/${repo}/git/refs`, token, {
      method: "POST",
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.sha }),
    });
  }

  return commit.sha;
}
