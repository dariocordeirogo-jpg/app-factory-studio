"use client";

import { useMemo, useState } from "react";

import { sampleManifest } from "@/lib/manifest";

interface PreviewFile {
  path: string;
  content: string;
}

interface PreviewResponse {
  files?: PreviewFile[];
  warnings?: string[];
  errors?: { field: string; message: string }[];
  error?: string;
}

interface GenerateResponse {
  ok?: boolean;
  repoUrl?: string;
  fileCount?: number;
  error?: string;
}

export default function Home() {
  const [manifest, setManifest] = useState(sampleManifest());
  const [files, setFiles] = useState<PreviewFile[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [githubToken, setGithubToken] = useState("");
  const [repoName, setRepoName] = useState("");
  const [isPrivate, setIsPrivate] = useState(true);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const active = useMemo(() => files.find((file) => file.path === activeFile) ?? files[0], [files, activeFile]);

  async function runPreview() {
    setPreviewing(true);
    setResult(null);
    setErrors([]);
    setWarnings([]);
    try {
      const response = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manifest }),
      });
      const data = (await response.json()) as PreviewResponse;
      if (!response.ok) {
        setErrors(data.errors ?? [{ field: "", message: data.error ?? "Preview failed." }]);
        setFiles([]);
        return;
      }
      setFiles(data.files ?? []);
      setWarnings(data.warnings ?? []);
      setActiveFile(data.files?.[0]?.path ?? null);
    } catch (error) {
      setErrors([{ field: "", message: (error as Error).message }]);
    } finally {
      setPreviewing(false);
    }
  }

  async function publish() {
    setPublishing(true);
    setResult(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manifest, githubToken, repoName, private: isPrivate }),
      });
      const data = (await response.json()) as GenerateResponse;
      if (!response.ok || !data.ok) {
        setResult({ ok: false, message: data.error ?? "Publish failed." });
        return;
      }
      setResult({ ok: true, message: `Published ${data.fileCount} files to ${data.repoUrl}` });
    } catch (error) {
      setResult({ ok: false, message: (error as Error).message });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <>
      <header className="site">
        <h1>App Factory Studio</h1>
        <span className="badge">build brief → Flutter app → GitHub</span>
        <a className="badge" href="/pornrock">PornRock CMS</a>
      </header>
      <main>
        <p className="note">
          Paste an <strong>app.yaml</strong> build brief. The studio generates a complete Flutter project with a
          RevenueCat paywall and AdMob wrapper, following the factory scaffold: <code>lib/core</code>,{" "}
          <code>lib/features/&lt;screen&gt;</code>, <code>lib/paywall</code>, <code>lib/ads</code>. Publishing creates a
          new repository on your GitHub account. Store policy guardrails ship inside the generated app.
        </p>

        <div className="workspace">
          <section className="panel">
            <h2>Build brief (app.yaml)</h2>
            <textarea value={manifest} onChange={(event) => setManifest(event.target.value)} spellCheck={false} />
            <div className="actions">
              <button onClick={runPreview} disabled={previewing}>
                {previewing ? "Generating..." : "Validate & preview"}
              </button>
              <button className="secondary" onClick={() => setManifest(sampleManifest())}>
                Load sample brief
              </button>
              <button className="secondary" onClick={() => setManifest("")}>
                Clear
              </button>
            </div>
            {errors.length > 0 && (
              <ul className="errors">
                {errors.map((error, index) => (
                  <li key={index}>
                    <strong>{error.field}</strong>: {error.message}
                  </li>
                ))}
              </ul>
            )}
            {warnings.length > 0 && (
              <>
                <p className="warncount">{warnings.length} policy warning(s):</p>
                <ul className="warnings">
                  {warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="panel">
            <h2>Generated project ({files.length} files)</h2>
            {files.length === 0 ? (
              <p className="note">Run &ldquo;Validate &amp; preview&rdquo; to generate the project files.</p>
            ) : (
              <>
                <div className="filelist">
                  {files.map((file) => (
                    <span
                      key={file.path}
                      className={`filechip${active?.path === file.path ? " active" : ""}`}
                      onClick={() => setActiveFile(file.path)}
                    >
                      {file.path}
                    </span>
                  ))}
                </div>
                <pre className="code">{active?.content}</pre>
              </>
            )}

            <h2 style={{ marginTop: 22 }}>Publish to GitHub</h2>
            <div className="publish">
              <input
                type="password"
                placeholder="GitHub token (repo scope) — create at github.com/settings/tokens"
                value={githubToken}
                onChange={(event) => setGithubToken(event.target.value)}
                autoComplete="off"
              />
              <input
                type="text"
                placeholder="repo-name (e.g. sleep-sounds-pro)"
                value={repoName}
                onChange={(event) => setRepoName(event.target.value)}
              />
              <button onClick={publish} disabled={publishing || !githubToken || !repoName}>
                {publishing ? "Publishing..." : "Publish"}
              </button>
            </div>
            <label className="checkbox">
              <input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} />
              Private repository
            </label>
            {result && (
              <p className={`result${result.ok ? "" : " error"}`}>
                {result.ok ? (
                  <>
                    Published {result.message.split(" ")[1]} files. Open the repo:{" "}
                    <a href={result.message.split("to ")[1]} target="_blank" rel="noreferrer">
                      {result.message.split("to ")[1]}
                    </a>{" "}
                    — then run <code>flutter create .</code> inside it (see README) before building.
                  </>
                ) : (
                  result.message
                )}
              </p>
            )}
            <p className="note">
              The token is sent only with this request and is never stored by the studio. For production use, set a
              <code> GITHUB_TOKEN</code> environment variable on your Vercel project and leave the field empty — the API
              then uses the server token.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
