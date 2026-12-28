"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminBootstrap, ContentItem, Role } from "@/lib/pornrock/types";
import styles from "../pornrock.module.css";

export function AdminDashboard({ email, role }: { email: string; role: Role }) {
  const router = useRouter();
  const [data, setData] = useState<AdminBootstrap | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/pornrock/admin", { cache: "no-store" });
      const body = await response.json() as AdminBootstrap & { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not load admin data.");
      setData(body);
      setError("");
    } catch (cause) {
      setError((cause as Error).message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function mutate(url: string, init: RequestInit, success: string, form?: HTMLFormElement) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(url, init);
      const body = await response.json() as { error?: string; errors?: string[] };
      if (!response.ok) throw new Error(body.errors?.join(" ") || body.error || "The operation failed.");
      setMessage(success);
      form?.reset();
      await load();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/pornrock/auth/logout", { method: "POST" });
    router.replace("/pornrock/admin/login");
    router.refresh();
  }

  function moderate(item: ContentItem, action: "approve" | "reject" | "archive" | "pending") {
    void mutate(`/api/pornrock/admin/content/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note: notes[item.id] || "" }),
    }, `Content marked as ${action === "approve" ? "approved" : action}.`);
  }

  if (!data) return <main className={styles.gate}><section className={styles.gateCard}><h1>Loading admin…</h1>{error && <p className={styles.error}>{error}</p>}<button className={styles.secondary} onClick={() => void load()}>Retry</button></section></main>;

  const counts = {
    pending: data.items.filter((item) => item.status === "pending").length,
    approved: data.items.filter((item) => item.status === "approved").length,
    rejected: data.items.filter((item) => item.status === "rejected").length,
    providers: data.providers.length,
  };

  return (
    <main className={styles.shell}>
      <header className={`${styles.header} ${styles.adminHeader}`}>
        <div><p className={styles.eyebrow}>PORNROCK · RESTRICTED</p><h1>Content administration</h1><p className={styles.muted}>{email} · {role}</p></div>
        <nav className={styles.nav}><a href="/pornrock">View catalog</a><button className={styles.linkButton} onClick={() => void logout()}>Sign out</button></nav>
      </header>
      <section className={styles.stats} aria-label="Content statistics">
        <div className={styles.stat}><strong>{counts.pending}</strong><span>Pending moderation</span></div>
        <div className={styles.stat}><strong>{counts.approved}</strong><span>Approved</span></div>
        <div className={styles.stat}><strong>{counts.rejected}</strong><span>Rejected</span></div>
        <div className={styles.stat}><strong>{counts.providers}</strong><span>Official providers</span></div>
      </section>
      {message && <p className={styles.success} role="status">{message}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.adminGrid}>
        <section className={`${styles.panel} ${styles.panelWide}`}>
          <div className={styles.panelHead}><h2>Upload for moderation</h2><span className={styles.badge}>Private until approved</span></div>
          <p className={styles.sectionHelp}>Submit only media you own or are licensed to publish. Record the rights and consent evidence outside this demo store, and use independent moderation before publication.</p>
          <form onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            void mutate("/api/pornrock/admin/upload", { method: "POST", body: new FormData(form) }, "Upload added to the moderation queue.", form);
          }}>
            <div className={styles.formGrid}>
              <label className={styles.field}>Title<input name="title" required minLength={3} maxLength={160} /></label>
              <label className={styles.field}>Category<input name="category" required maxLength={80} /></label>
              <label className={`${styles.field} ${styles.wide}`}>Description<textarea name="description" maxLength={5000} /></label>
              <label className={styles.field}>Tags (comma separated)<input name="tags" maxLength={480} /></label>
              <label className={styles.field}>Media file<input name="file" type="file" required accept="video/mp4,video/webm,image/jpeg,image/png,image/webp" /></label>
              <label className={styles.field}>License kind<select name="licenseKind"><option value="owned">Owned</option><option value="licensed">Licensed</option></select></label>
              <label className={styles.field}>Rights holder<input name="licenseHolder" required maxLength={160} /></label>
              <label className={styles.field}>License / ownership record<input name="licenseReference" required maxLength={200} /></label>
              <label className={styles.field}>License expiration (optional)<input name="licenseExpiresAt" type="date" /></label>
              <label className={`${styles.field} ${styles.wide}`}>Consent and adult-age record reference<input name="consentReference" required maxLength={200} /></label>
            </div>
            <label className={styles.check}><input name="rightsConfirmed" type="checkbox" value="true" required /> I confirm that the rights holder and license or ownership record have been verified.</label>
            <label className={styles.check}><input name="adultsConfirmed" type="checkbox" value="true" required /> I confirm that every depicted person is an adult and that required consent records are available.</label>
            <button className={styles.primary} disabled={busy} type="submit">Upload to moderation</button>
          </form>
        </section>

        <section className={`${styles.panel} ${styles.panelWide}`}>
          <div className={styles.panelHead}><h2>Moderation queue</h2><span className={styles.badge}>{data.items.length} records</span></div>
          <p className={styles.sectionHelp}>The uploader cannot approve their own upload. Archiving hides content without deleting its audit history.</p>
          <div className={styles.contentList}>
            {data.items.length === 0 && <p className={styles.muted}>No content records.</p>}
            {data.items.map((item) => <article className={styles.contentItem} key={item.id}>
              <h3>{item.title}<span className={styles.status}>{item.status}</span></h3>
              <p className={styles.contentMeta}>{item.category} · {item.source} · by {item.createdBy}<br />Rights: {item.license.holder} · {item.license.kind} · {item.license.reference}{item.license.expiresAt ? ` · expires ${item.license.expiresAt}` : ""}<br />Consent record: {item.consent.reference} · File: {item.file?.originalName || item.remoteMimeType || "none"}</p>
              <input className={styles.noteInput} aria-label={`Moderation note for ${item.title}`} placeholder="Moderation note (optional)" value={notes[item.id] ?? item.moderationNote ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} />
              <div className={styles.actions}>
                <button className={styles.primary} disabled={busy || item.createdBy === email} title={item.createdBy === email ? "Independent moderation required" : "Approve"} onClick={() => moderate(item, "approve")}>Approve</button>
                <button className={styles.danger} disabled={busy} onClick={() => moderate(item, "reject")}>Reject</button>
                <button className={styles.secondary} disabled={busy} onClick={() => moderate(item, "archive")}>Archive</button>
                <button className={styles.secondary} disabled={busy} onClick={() => moderate(item, "pending")}>Move to pending</button>
              </div>
            </article>)}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHead}><h2>Official API providers</h2><span className={styles.badge}>Admin only</span></div>
          <p className={styles.sectionHelp}>Providers are disabled on creation. Configure an HTTPS allowlist and a provider token environment variable on the server. Sync imports metadata only; every item remains pending.</p>
          {role === "admin" && <form className={styles.providerForm} onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const values = new FormData(form);
            void mutate("/api/pornrock/admin/providers", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: values.get("name"), endpoint: values.get("endpoint"), tokenEnv: values.get("tokenEnv") }),
            }, "Disabled provider added.", form);
          }}>
            <label>Name<input name="name" required maxLength={100} /></label>
            <label>Official HTTPS endpoint<input name="endpoint" type="url" required placeholder="https://api.provider.example/feed" /></label>
            <label>Token env name<input name="tokenEnv" required placeholder="PORNROCK_PROVIDER_EXAMPLE" pattern="PORNROCK_PROVIDER_[A-Z0-9_]+" /></label>
            <button className={styles.secondary} disabled={busy} type="submit">Add disabled provider</button>
          </form>}
          <div className={styles.providerList}>
            {data.providers.map((provider) => <article className={styles.providerItem} key={provider.id}>
              <h3>{provider.name}<span className={styles.status}>{provider.enabled ? "enabled" : "disabled"}</span></h3>
              <p className={styles.contentMeta}>{provider.endpoint}<br />Token variable: {provider.tokenEnv} · Last sync: {provider.lastSyncAt || "never"}</p>
              {role === "admin" && <div className={styles.actions}>
                <button className={styles.secondary} disabled={busy} onClick={() => void mutate(`/api/pornrock/admin/providers/${provider.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !provider.enabled }) }, `Provider ${provider.enabled ? "disabled" : "enabled"}.`)}>{provider.enabled ? "Disable" : "Enable"}</button>
                <button className={styles.primary} disabled={busy || !provider.enabled} onClick={() => void mutate(`/api/pornrock/admin/providers/${provider.id}/sync`, { method: "POST" }, "Official feed synchronized; imports are pending moderation.")}>Sync official feed</button>
              </div>}
            </article>)}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHead}><h2>Defensive URL denylist</h2><span className={styles.status}>{data.denylist.enabled ? "enabled" : "disabled"}</span></div>
          <p className={styles.sectionHelp}>Optional local blocking for submitted external URLs. It never visits listed sites. Enable with <code>PORNROCK_DENYLIST_ENABLED=true</code>; the denylist overrides the provider allowlist.</p>
          <p className={styles.contentMeta}>{data.denylist.domains} domains · Imported {data.denylist.importedAt}<br />Source blob: {data.denylist.sourceBlobSha}<br /><a href={data.denylist.source} target="_blank" rel="noreferrer">Source and MIT license</a></p>
        </section>

        <section className={`${styles.panel} ${styles.panelWide}`}>
          <div className={styles.panelHead}><h2>Audit trail</h2><span className={styles.badge}>Latest {data.audit.length}</span></div>
          <div className={styles.auditList}>{data.audit.length === 0 ? <p className={styles.muted}>No audit events.</p> : data.audit.map((entry) => <div className={styles.auditItem} key={entry.id}><strong>{entry.action}</strong> · {entry.at}<br />{entry.actor} · {entry.summary}</div>)}</div>
        </section>
      </div>
    </main>
  );
}
