"use client";

import { useId, useState } from "react";
import { Icon, Spinner } from "./ui";
import styles from "../pornrock.module.css";

export function UrlCheck() {
  const inputId = useId();
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<{ message: string; allowed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function check(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/pornrock/url-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body = await response.json() as { allowed?: boolean; error?: string; denylistEnabled?: boolean };
      if (!response.ok) throw new Error(body.error || "URL check failed.");
      setResult({
        allowed: Boolean(body.allowed),
        message: body.allowed ? `Allowed by the local denylist (${body.denylistEnabled ? "enabled" : "disabled"}). No request was made.` : "Blocked by the local denylist. No request was made.",
      });
    } catch (cause) {
      setResult({ allowed: false, message: (cause as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return <form className={styles.urlForm} onSubmit={check}>
    <label className={styles.field} htmlFor={inputId}><span>External URL</span><span className={styles.urlInputWrap}><Icon name="search" size={17} /><input id={inputId} type="url" value={url} onChange={(event) => setUrl(event.target.value)} required maxLength={2000} placeholder="https://example.com/path" /></span></label>
    <button className={styles.secondaryButton} disabled={busy} type="submit">{busy ? <Spinner label="Checking URL" /> : <>Check without visiting <Icon name="arrow" size={15} /></>}</button>
    {result && <p className={result.allowed ? styles.successMessage : styles.errorMessage} role="status"><Icon name={result.allowed ? "check" : "alert"} size={16} />{result.message}</p>}
    <p className={styles.fieldHint}>Local validation only. The submitted URL is never fetched.</p>
  </form>;
}
