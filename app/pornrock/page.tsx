import Link from "next/link";
import { AgeGate } from "./components/age-gate";
import { ExitAgeGate } from "./components/exit-age-gate";
import { UrlCheck } from "./components/url-check";
import { currentAgeAttestation, currentSession } from "@/lib/pornrock/server";
import { readDatabase } from "@/lib/pornrock/store";
import { licenseCurrent, toPublicItem } from "@/lib/pornrock/validation";
import styles from "./pornrock.module.css";

export const dynamic = "force-dynamic";

export default async function PornRockPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const allowed = await currentAgeAttestation();
  if (!allowed) return <AgeGate />;
  const [{ q = "", category = "" }, session, database] = await Promise.all([searchParams, currentSession(), readDatabase()]);
  const query = q.trim().toLowerCase().slice(0, 100);
  const items = database.items
    .filter((item) => item.status === "approved" && licenseCurrent(item.license))
    .filter((item) => !category || item.category === category)
    .filter((item) => !query || `${item.title} ${item.description} ${item.tags.join(" ")}`.toLowerCase().includes(query))
    .map((item) => toPublicItem(item, `/api/pornrock/media/${item.id}`))
    .filter((item) => item !== null);
  const categories = [...new Set(database.items.filter((item) => item.status === "approved").map((item) => item.category))].sort();

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>LICENSED MEDIA · 18+</p><h1>PornRock</h1></div>
        <nav className={styles.nav} aria-label="Account">
          {session && <Link href="/pornrock/admin">Admin</Link>}
          <ExitAgeGate />
        </nav>
      </header>
      <section className={styles.notice}>Only content with recorded rights, adult-subject evidence, and independent moderation is published. No third-party scraping is used.</section>
      <UrlCheck />
      <form className={styles.filters} action="/pornrock" method="get">
        <label>Search<input type="search" name="q" defaultValue={q} placeholder="Title, description, or tag" maxLength={100} /></label>
        <label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{categories.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select></label>
        <button className={styles.primary} type="submit">Filter</button>
      </form>
      {items.length === 0 ? <section className={styles.empty}><h2>No approved titles found</h2><p>New uploads and official API imports appear here only after moderation.</p></section> : (
        <section className={styles.grid} aria-label="Approved media">
          {items.map((item) => (
            <article className={styles.card} key={item.id}>
              <div className={styles.media}>
                {item.mediaKind === "video" ? <video controls preload="none" src={item.mediaUrl}>Your browser does not support video.</video> : <a href={item.mediaUrl} target="_blank" rel="noreferrer"><img src={item.mediaUrl} alt={item.title} /></a>}
              </div>
              <div className={styles.cardBody}>
                <p className={styles.category}>{item.category}</p>
                <h2>{item.title}</h2>
                {item.description && <p>{item.description}</p>}
                <div className={styles.tags}>{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <p className={styles.muted}>Rights holder: {item.licenseHolder}{item.providerName ? ` · Provider: ${item.providerName}` : ""}</p>
                {item.canonicalUrl && <a className={styles.secondaryLink} href={item.canonicalUrl} target="_blank" rel="nofollow noreferrer">Official source</a>}
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
