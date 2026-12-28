"use client";

import { useState } from "react";
import styles from "../pornrock.module.css";

export function UrlCheck() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  async function check(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult("");
    try {
      const response = await fetch("/api/pornrock/url-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body = await response.json() as { allowed?: boolean; error?: string; denylistEnabled?: boolean };
      if (!response.ok) throw new Error(body.error || "URL check failed.");
      setResult(body.allowed ? `Allowed by the local denylist (${body.denylistEnabled ? "enabled" : "disabled"}). No request was made.` : "Blocked by the local denylist. No request was made.");
    } catch (cause) {
      setResult((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <form className={styles.filters} onSubmit={check}>
    <label>Screen an external URL<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} required maxLength={2000} placeholder="https://example.com/path" /></label>
    <button className={styles.secondary} disabled={busy} type="submit">Check without visiting</button>
    {result && <p className={styles.muted} role="status">{result}</p>}
  </form>;
}
