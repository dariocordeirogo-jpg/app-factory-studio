"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminBootstrap, AuditEntry, ContentItem, ContentStatus, Role } from "@/lib/pornrock/types";
import { Brand, EmptyState, Icon, Spinner, StatusBadge } from "./ui";
import type { IconName } from "./ui";
import styles from "../pornrock.module.css";

type AdminTab = "overview" | "moderation" | "upload" | "providers" | "audit";
type QueueFilter = "all" | ContentStatus;

const tabs: { id: AdminTab; label: string; icon: IconName; description: string }[] = [
  { id: "overview", label: "Overview", icon: "collection", description: "A clear view of your catalog and publishing safeguards." },
  { id: "moderation", label: "Moderation", icon: "shield", description: "Review evidence and make independent publishing decisions." },
  { id: "upload", label: "New submission", icon: "upload", description: "Add owned or licensed media to the private review queue." },
  { id: "providers", label: "Providers", icon: "provider", description: "Manage authorized official APIs and defensive URL controls." },
  { id: "audit", label: "Audit trail", icon: "audit", description: "Trace moderation and account activity across the workspace." },
];

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
}

function AuditList({ entries, limit }: { entries: AuditEntry[]; limit?: number }) {
  const visible = typeof limit === "number" ? entries.slice(0, limit) : entries;
  if (visible.length === 0) return <EmptyState icon="audit" title="No activity yet" description="Moderation, provider, and account events will appear here." />;
  return <div className={styles.auditList}>{visible.map((entry) => <article className={styles.auditItem} key={entry.id}>
    <span className={styles.auditIcon}><Icon name="audit" size={17} /></span>
    <div className={styles.auditCopy}><div className={styles.auditTitle}><strong>{entry.action}</strong><time dateTime={entry.at}>{formatDate(entry.at)}</time></div><p>{entry.summary}</p><span className={styles.auditActor}>{entry.actor}{entry.targetId ? ` · ${entry.targetId}` : ""}</span></div>
  </article>)}</div>;
}

export function AdminDashboard({ email, role }: { email: string; role: Role }) {
  const router = useRouter();
  const [data, setData] = useState<AdminBootstrap | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [queueQuery, setQueueQuery] = useState("");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/pornrock/admin", { cache: "no-store" });
      if (response.status === 401) {
        router.replace("/pornrock/admin/login");
        return;
      }
      const body = await response.json() as AdminBootstrap & { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not load admin data.");
      setData(body);
      setError("");
    } catch (cause) {
      setError((cause as Error).message);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function mutate(url: string, init: RequestInit, success: string, form?: HTMLFormElement): Promise<boolean> {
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
      return true;
    } catch (cause) {
      setError((cause as Error).message);
      return false;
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
    }, `“${item.title}” marked as ${action === "approve" ? "approved" : action}.`);
  }

  const counts = useMemo(() => ({
    pending: data?.items.filter((item) => item.status === "pending").length ?? 0,
    approved: data?.items.filter((item) => item.status === "approved").length ?? 0,
    rejected: data?.items.filter((item) => item.status === "rejected").length ?? 0,
    providers: data?.providers.length ?? 0,
  }), [data]);

  const filteredItems = useMemo(() => {
    if (!data) return [];
    const query = queueQuery.trim().toLowerCase();
    return data.items.filter((item) => (queueFilter === "all" || item.status === queueFilter) && (!query || `${item.title} ${item.category} ${item.createdBy} ${item.license.holder}`.toLowerCase().includes(query)));
  }, [data, queueFilter, queueQuery]);

  if (!data) return <main id="main-content" className={styles.adminLoading}>
    <div className={styles.loadingCard}><Brand /><Spinner label="Loading studio" /><h1>Preparing your studio…</h1><p>Loading the moderation queue and publishing safeguards.</p>{error && <><p className={styles.errorMessage} role="alert"><Icon name="alert" size={16} />{error}</p><button type="button" className={styles.secondaryButton} onClick={() => void load()}><Icon name="refresh" size={15} /> Try again</button></>}</div>
  </main>;

  const active = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];
  const pendingItems = data.items.filter((item) => item.status === "pending");
  const hasQueueFilters = queueFilter !== "all" || queueQuery.trim().length > 0;

  function renderModerationCard(item: ContentItem) {
    const selfApproval = item.createdBy === email;
    return <article className={styles.moderationCard} key={item.id}>
      <div className={styles.moderationCardHeader}>
        <div><div className={styles.cardMeta}><StatusBadge status={item.status} /><span>{item.source === "provider" ? "Official API" : "Direct upload"}</span><span>·</span><span>{formatDate(item.createdAt)}</span></div><h3>{item.title}</h3><p>{item.category} · Submitted by {item.createdBy}</p></div>
        <span className={styles.fileType}><Icon name="file" size={15} />{item.file?.mimeType || item.remoteMimeType || "No media"}</span>
      </div>
      <dl className={styles.evidenceGrid}>
        <div><dt>Rights holder</dt><dd>{item.license.holder}</dd></div>
        <div><dt>License record</dt><dd>{item.license.reference}<span>{item.license.kind}{item.license.expiresAt ? ` · expires ${item.license.expiresAt}` : " · no expiration"}</span></dd></div>
        <div><dt>Consent record</dt><dd>{item.consent.reference}<span>Adult subjects confirmed</span></dd></div>
        <div><dt>Media</dt><dd>{item.file?.originalName || item.remoteMediaUrl || "No file"}<span>{item.file ? `${Math.ceil(item.file.size / 1024)} KB · SHA-256 recorded` : "Remote reference"}</span></dd></div>
      </dl>
      <label className={styles.noteField}><span>Moderation note <small>Optional, visible to the team</small></span><textarea rows={2} value={notes[item.id] ?? item.moderationNote ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} placeholder="Add context for this decision…" /></label>
      {selfApproval && <p className={styles.inlineHint}><Icon name="lock" size={14} /> You submitted this item. Another moderator must approve it.</p>}
      <div className={styles.moderationActions}>
        <button type="button" className={styles.primaryButton} disabled={busy || selfApproval} title={selfApproval ? "Independent moderation required" : "Approve and publish"} onClick={() => moderate(item, "approve")}><Icon name="check" size={16} /> Approve</button>
        <button type="button" className={styles.dangerButton} disabled={busy} onClick={() => moderate(item, "reject")}>Reject</button>
        <button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => moderate(item, "archive")}>Archive</button>
        <button type="button" className={styles.textButton} disabled={busy} onClick={() => moderate(item, "pending")}>Move to pending</button>
      </div>
    </article>;
  }

  return <div className={styles.adminPage}>
    <header className={styles.adminTopbar}>
      <div className={styles.adminTopbarInner}>
        <div className={styles.adminBrandGroup}><Brand compact /><span className={styles.studioLabel}>STUDIO</span></div>
        <div className={styles.adminTopbarActions}>
          <Link className={styles.topbarLink} href="/pornrock"><Icon name="external" size={15} /><span>View catalog</span></Link>
          <div className={styles.userChip}><span className={styles.avatar}>{email.slice(0, 1).toUpperCase()}</span><span><strong>{email}</strong><small>{role} account</small></span></div>
          <button type="button" className={styles.signOutButton} onClick={() => void logout()}><Icon name="logout" size={16} /><span>Sign out</span></button>
        </div>
      </div>
    </header>
    <div className={styles.adminLayout}>
      <aside className={styles.adminSidebar}>
        <p className={styles.sidebarLabel}>WORKSPACE</p>
        <nav className={styles.adminNav} aria-label="Studio sections">
          {tabs.map((tab) => <button type="button" key={tab.id} className={activeTab === tab.id ? styles.adminNavActive : styles.adminNavButton} onClick={() => { setActiveTab(tab.id); setMessage(""); setError(""); }} aria-current={activeTab === tab.id ? "page" : undefined}>
            <Icon name={tab.icon} size={18} /><span>{tab.label}</span>{tab.id === "moderation" && counts.pending > 0 && <span className={styles.navCount}>{counts.pending}</span>}
          </button>)}
        </nav>
        <div className={styles.sidebarNote}><Icon name="shield" size={19} /><p><strong>Independent by design</strong><br />Uploaders cannot approve their own submissions.</p></div>
        <div className={styles.sidebarFooter}>PORNROCK / STUDIO<br /><span>Licensed media, clearly moderated.</span></div>
      </aside>
      <main id="main-content" className={styles.adminMain}>
        <div className={styles.adminPageHeading}>
          <div><p className={styles.eyebrow}>PORNROCK / {active.label.toUpperCase()}</p><h1>{active.label}</h1><p>{active.description}</p></div>
          <span className={styles.roleBadge}><Icon name="lock" size={14} />{role}</span>
        </div>
        <div className={styles.feedbackRegion} aria-live="polite">{message && <p className={styles.successMessage} role="status"><Icon name="check" size={17} />{message}</p>}{error && <p className={styles.errorMessage} role="alert"><Icon name="alert" size={17} />{error}</p>}</div>

        {activeTab === "overview" && <>
          <section className={styles.statsGrid} aria-label="Catalog statistics">
            <button type="button" className={styles.statCard} data-tone="coral" onClick={() => { setActiveTab("moderation"); setQueueFilter("pending"); setQueueQuery(""); }}><span className={styles.statTop}><span>Pending review</span><Icon name="clock" size={19} /></span><strong>{counts.pending}</strong><span className={styles.statDescription}>Awaiting independent moderation</span><span className={styles.statLink}>Review queue <Icon name="arrow" size={14} /></span></button>
            <button type="button" className={styles.statCard} data-tone="mint" onClick={() => { setActiveTab("moderation"); setQueueFilter("approved"); setQueueQuery(""); }}><span className={styles.statTop}><span>Published</span><Icon name="check" size={19} /></span><strong>{counts.approved}</strong><span className={styles.statDescription}>Approved titles in the catalog</span><span className={styles.statLink}>View published <Icon name="arrow" size={14} /></span></button>
            <button type="button" className={styles.statCard} data-tone="lilac" onClick={() => { setActiveTab("moderation"); setQueueFilter("rejected"); setQueueQuery(""); }}><span className={styles.statTop}><span>Rejected</span><Icon name="alert" size={19} /></span><strong>{counts.rejected}</strong><span className={styles.statDescription}>Submissions not published</span><span className={styles.statLink}>View decisions <Icon name="arrow" size={14} /></span></button>
            <button type="button" className={styles.statCard} data-tone="blue" onClick={() => setActiveTab("providers")}><span className={styles.statTop}><span>Providers</span><Icon name="provider" size={19} /></span><strong>{counts.providers}</strong><span className={styles.statDescription}>Authorized official API connections</span><span className={styles.statLink}>Manage providers <Icon name="arrow" size={14} /></span></button>
          </section>
          <div className={styles.overviewGrid}>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>NEEDS ATTENTION</p><h2>Moderation pulse</h2></div><button type="button" className={styles.textButton} onClick={() => setActiveTab("moderation")}>View all <Icon name="arrow" size={14} /></button></div>
              {pendingItems.length === 0 ? <EmptyState icon="check" title="You’re all caught up" description="There are no submissions waiting for review." action={<button type="button" className={styles.secondaryButton} onClick={() => setActiveTab("upload")}><Icon name="plus" size={15} /> New submission</button>} /> : <div className={styles.queuePreview}>{pendingItems.slice(0, 4).map((item) => <button type="button" className={styles.queuePreviewItem} key={item.id} onClick={() => setActiveTab("moderation")}><span className={styles.queuePreviewIcon}><Icon name="file" size={18} /></span><span><strong>{item.title}</strong><small>{item.category} · {item.createdBy}</small></span><StatusBadge status={item.status} /><Icon name="arrow" size={15} /></button>)}</div>}
            </section>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>SAFEGUARDS</p><h2>Publishing health</h2></div><span className={styles.healthBadge}><span /> Active</span></div>
              <div className={styles.healthList}>
                <div><span className={styles.healthIcon}><Icon name="shield" size={18} /></span><span><strong>Independent moderation</strong><small>Self-approval is blocked</small></span><Icon name="check" size={16} className={styles.healthCheck} /></div>
                <div><span className={styles.healthIcon}><Icon name="file" size={18} /></span><span><strong>License expiration checks</strong><small>Expired licenses leave the catalog</small></span><Icon name="check" size={16} className={styles.healthCheck} /></div>
                <div><span className={styles.healthIcon}><Icon name="lock" size={18} /></span><span><strong>Defensive URL denylist</strong><small>{data.denylist.enabled ? `${data.denylist.domains.toLocaleString()} domains enabled` : "Optional control is disabled"}</small></span><StatusBadge status={data.denylist.enabled ? "enabled" : "disabled"} /></div>
              </div>
              <button type="button" className={styles.panelTextLink} onClick={() => setActiveTab("providers")}>Manage safety controls <Icon name="arrow" size={14} /></button>
            </section>
          </div>
          <section className={`${styles.panel} ${styles.overviewActivity}`}>
            <div className={styles.panelHead}><div><p className={styles.eyebrow}>LATEST ACTIVITY</p><h2>Recent decisions</h2></div><button type="button" className={styles.textButton} onClick={() => setActiveTab("audit")}>Open audit trail <Icon name="arrow" size={14} /></button></div>
            <AuditList entries={data.audit} limit={4} />
          </section>
        </>}

        {activeTab === "moderation" && <section className={styles.panel}>
          <div className={styles.panelHead}><div><p className={styles.eyebrow}>REVIEW QUEUE</p><h2>Submissions <span className={styles.headingCount}>{data.items.length}</span></h2></div><button type="button" className={styles.primaryButton} onClick={() => setActiveTab("upload")}><Icon name="plus" size={16} /> New submission</button></div>
          <div className={styles.queueToolbar}>
            <label className={styles.queueSearch}><Icon name="search" size={17} /><span className={styles.srOnly}>Search submissions</span><input type="search" value={queueQuery} onChange={(event) => setQueueQuery(event.target.value)} placeholder="Search title, category, submitter…" /></label>
            <div className={styles.filterPills} role="group" aria-label="Filter submissions by status">{(["all", "pending", "approved", "rejected", "archived"] as QueueFilter[]).map((filter) => <button type="button" key={filter} className={queueFilter === filter ? styles.filterPillActive : styles.filterPill} onClick={() => setQueueFilter(filter)} aria-pressed={queueFilter === filter}>{filter === "all" ? "All" : filter}</button>)}</div>
            {hasQueueFilters && <button type="button" className={styles.textButton} onClick={() => { setQueueQuery(""); setQueueFilter("all"); }}><Icon name="refresh" size={14} /> Reset</button>}
          </div>
          <p className={styles.queueResultCount}>Showing {filteredItems.length} of {data.items.length} submissions</p>
          {filteredItems.length === 0 ? <EmptyState icon="search" title={hasQueueFilters ? "No submissions match" : "The review queue is clear"} description={hasQueueFilters ? "Try another search or reset the filters." : "New uploads and official API imports will appear here for independent review."} action={hasQueueFilters ? <button type="button" className={styles.secondaryButton} onClick={() => { setQueueQuery(""); setQueueFilter("all"); }}>Reset filters</button> : <button type="button" className={styles.primaryButton} onClick={() => setActiveTab("upload")}><Icon name="plus" size={15} /> New submission</button>} /> : <div className={styles.moderationList}>{filteredItems.map(renderModerationCard)}</div>}
        </section>}

        {activeTab === "upload" && <div className={styles.uploadLayout}>
          <section className={styles.panel}>
            <div className={styles.panelHead}><div><p className={styles.eyebrow}>NEW SUBMISSION</p><h2>Add to the review queue</h2></div><span className={styles.privateBadge}><Icon name="lock" size={13} /> Private until approved</span></div>
            <p className={styles.panelIntro}>Submit only media you own or are licensed to publish. Required evidence is checked again during independent moderation.</p>
            <form onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const success = await mutate("/api/pornrock/admin/upload", { method: "POST", body: new FormData(form) }, "Submission added to the moderation queue.", form);
              if (success) { setActiveTab("moderation"); setQueueFilter("pending"); setQueueQuery(""); }
            }}>
              <fieldset className={styles.formSection}><legend><span>01</span> Media details</legend><div className={styles.formGrid}>
                <label className={styles.field}><span>Title <b>*</b></span><input name="title" required minLength={3} maxLength={160} placeholder="A clear, descriptive title" /></label>
                <label className={styles.field}><span>Category <b>*</b></span><input name="category" required maxLength={80} placeholder="e.g. Documentary" /></label>
                <label className={`${styles.field} ${styles.wide}`}><span>Description</span><textarea name="description" maxLength={5000} rows={4} placeholder="Tell reviewers what this submission contains…" /></label>
                <label className={styles.field}><span>Tags <small>Comma separated</small></span><input name="tags" maxLength={480} placeholder="editorial, licensed, interview" /></label>
                <label className={styles.field}><span>Media file <b>*</b></span><span className={styles.fileInputWrap}><Icon name="upload" size={18} /><input name="file" type="file" required accept="video/mp4,video/webm,image/jpeg,image/png,image/webp" /></span><small className={styles.fieldHint}>MP4, WebM, JPEG, PNG, or WebP. Server size limits apply.</small></label>
              </div></fieldset>
              <fieldset className={styles.formSection}><legend><span>02</span> Rights & evidence</legend><div className={styles.formGrid}>
                <label className={styles.field}><span>License kind <b>*</b></span><select name="licenseKind"><option value="owned">Owned by me / my organization</option><option value="licensed">Licensed from a rights holder</option></select></label>
                <label className={styles.field}><span>Rights holder <b>*</b></span><input name="licenseHolder" required maxLength={160} placeholder="Person or organization" /></label>
                <label className={styles.field}><span>License / ownership record <b>*</b></span><input name="licenseReference" required maxLength={200} placeholder="Contract or record reference" /></label>
                <label className={styles.field}><span>License expiration <small>Optional</small></span><input name="licenseExpiresAt" type="date" /></label>
                <label className={`${styles.field} ${styles.wide}`}><span>Consent and adult-age record <b>*</b></span><input name="consentReference" required maxLength={200} placeholder="Reference to your secured consent records" /><small className={styles.fieldHint}>Do not paste identity documents or sensitive personal data into this field.</small></label>
              </div></fieldset>
              <fieldset className={styles.formSection}><legend><span>03</span> Confirmation</legend><div className={styles.confirmationList}>
                <label className={styles.consentCheck}><input name="rightsConfirmed" type="checkbox" value="true" required /><span className={styles.customCheckbox}><Icon name="check" size={13} /></span><span>I confirm that the rights holder and license or ownership record have been verified.</span></label>
                <label className={styles.consentCheck}><input name="adultsConfirmed" type="checkbox" value="true" required /><span className={styles.customCheckbox}><Icon name="check" size={13} /></span><span>I confirm that every depicted person is an adult and that required consent records are available.</span></label>
              </div></fieldset>
              <div className={styles.formSubmitRow}><p><Icon name="shield" size={15} /> Another moderator must approve this submission.</p><button className={styles.primaryButton} disabled={busy} type="submit">{busy ? <Spinner label="Uploading submission" /> : <><Icon name="upload" size={16} /> Submit for review</>}</button></div>
            </form>
          </section>
          <aside className={styles.uploadAside}><div className={styles.asideCard}><span className={styles.asideIcon}><Icon name="shield" size={22} /></span><h3>Before you submit</h3><ul><li>Verify the rights holder and territory.</li><li>Check license expiration dates.</li><li>Keep consent records secured offline.</li><li>Use a second reviewer for publication.</li></ul></div><div className={styles.asideNote}><Icon name="lock" size={17} /><p>Files are stored privately and never appear in the public catalog before approval.</p></div></aside>
        </div>}

        {activeTab === "providers" && <div className={styles.providersLayout}>
          <div>
            <section className={styles.panel}>
              <div className={styles.panelHead}><div><p className={styles.eyebrow}>OFFICIAL CONNECTIONS</p><h2>API providers</h2></div><span className={styles.privateBadge}><Icon name="lock" size={13} /> Admin controlled</span></div>
              <p className={styles.panelIntro}>Connect only authorized official APIs. Providers are disabled on creation, and every import remains pending moderation.</p>
              {role === "admin" ? <form className={styles.providerForm} onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const values = new FormData(form);
                void mutate("/api/pornrock/admin/providers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: values.get("name"), endpoint: values.get("endpoint"), tokenEnv: values.get("tokenEnv") }) }, "Disabled provider added.", form);
              }}>
                <label className={styles.field}><span>Provider name <b>*</b></span><input name="name" required maxLength={100} placeholder="Official provider" /></label>
                <label className={styles.field}><span>HTTPS endpoint <b>*</b></span><input name="endpoint" type="url" required placeholder="https://api.provider.example/feed" /></label>
                <label className={styles.field}><span>Token environment variable <b>*</b></span><input name="tokenEnv" required placeholder="PORNROCK_PROVIDER_EXAMPLE" pattern="PORNROCK_PROVIDER_[A-Z0-9_]+" /><small className={styles.fieldHint}>Only the variable name is stored; the token stays on the server.</small></label>
                <button className={styles.secondaryButton} disabled={busy} type="submit"><Icon name="plus" size={15} /> Add disabled provider</button>
              </form> : <p className={styles.inlineHint}><Icon name="lock" size={14} /> Provider changes are restricted to administrator accounts.</p>}
              <div className={styles.providerList}>{data.providers.length === 0 ? <EmptyState icon="provider" title="No providers connected" description="Add an authorized official API to begin importing metadata for review." /> : data.providers.map((provider) => <article className={styles.providerCard} key={provider.id}>
                <div className={styles.providerCardHeader}><span className={styles.providerIcon}><Icon name="provider" size={20} /></span><div><h3>{provider.name}</h3><StatusBadge status={provider.enabled ? "enabled" : "disabled"} /></div><span className={styles.providerId}>{provider.id.slice(0, 8)}</span></div>
                <dl className={styles.providerMeta}><div><dt>Endpoint</dt><dd>{provider.endpoint}</dd></div><div><dt>Token variable</dt><dd>{provider.tokenEnv}</dd></div><div><dt>Last sync</dt><dd>{provider.lastSyncAt ? formatDate(provider.lastSyncAt) : "Never"}</dd></div></dl>
                {role === "admin" && <div className={styles.moderationActions}><button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => void mutate(`/api/pornrock/admin/providers/${provider.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !provider.enabled }) }, `Provider ${provider.enabled ? "disabled" : "enabled"}.`)}>{provider.enabled ? "Disable" : "Enable"}</button><button type="button" className={styles.primaryButton} disabled={busy || !provider.enabled} onClick={() => void mutate(`/api/pornrock/admin/providers/${provider.id}/sync`, { method: "POST" }, "Official feed synchronized; imports are pending moderation.")}><Icon name="refresh" size={15} /> Sync official feed</button></div>}
              </article>)}</div>
            </section>
          </div>
          <aside className={styles.uploadAside}>
            <section className={styles.panel}><div className={styles.panelHead}><div><p className={styles.eyebrow}>DEFENSIVE CONTROL</p><h2>URL denylist</h2></div><StatusBadge status={data.denylist.enabled ? "enabled" : "disabled"} /></div><p className={styles.panelIntro}>Optional local blocking for submitted external URLs. It never visits listed sites and overrides the provider allowlist when enabled.</p><dl className={styles.denylistMeta}><div><dt>Domains</dt><dd>{data.denylist.domains.toLocaleString()}</dd></div><div><dt>Imported</dt><dd>{formatDate(data.denylist.importedAt)}</dd></div><div><dt>Source blob</dt><dd>{data.denylist.sourceBlobSha}</dd></div></dl><code className={styles.envCode}>PORNROCK_DENYLIST_ENABLED=true</code><a className={styles.panelTextLink} href={data.denylist.source} target="_blank" rel="noreferrer">Source and MIT license <Icon name="external" size={14} /></a></section>
            <div className={styles.asideNote}><Icon name="alert" size={17} /><p>Allowlist an official origin in <code>PORNROCK_PROVIDER_ALLOWLIST</code> before enabling a provider.</p></div>
          </aside>
        </div>}

        {activeTab === "audit" && <section className={styles.panel}>
          <div className={styles.panelHead}><div><p className={styles.eyebrow}>ACCOUNTABILITY</p><h2>Audit trail <span className={styles.headingCount}>{data.audit.length}</span></h2></div><span className={styles.privateBadge}><Icon name="lock" size={13} /> Team only</span></div>
          <p className={styles.panelIntro}>A chronological record of moderation, provider, and account activity. Sensitive tokens and credentials are never written to this log.</p>
          <AuditList entries={data.audit} />
        </section>}
      </main>
    </div>
  </div>;
}
