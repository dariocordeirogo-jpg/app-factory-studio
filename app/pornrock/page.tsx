import Link from "next/link";
import type { PublicContentItem } from "@/lib/pornrock/types";
import { AgeGate } from "./components/age-gate";
import { CatalogCard } from "./components/catalog-card";
import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import { EmptyState, Icon } from "./components/ui";
import { UrlCheck } from "./components/url-check";
import { currentAgeAttestation, currentSession } from "@/lib/pornrock/server";
import { readDatabase } from "@/lib/pornrock/store";
import { licenseCurrent, toPublicItem } from "@/lib/pornrock/validation";
import styles from "./pornrock.module.css";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string; category?: string };

function catalogPath(q: string, category?: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  const query = params.toString();
  return `/pornrock${query ? `?${query}` : ""}#discover`;
}

export default async function PornRockPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const allowed = await currentAgeAttestation();
  if (!allowed) return <AgeGate />;
  const [{ q = "", category = "" }, session, database] = await Promise.all([searchParams, currentSession(), readDatabase()]);
  const query = q.trim().slice(0, 100);
  const normalizedQuery = query.toLowerCase();
  const approvedItems = database.items.filter((item) => item.status === "approved" && licenseCurrent(item.license));
  const categories = [...new Set(approvedItems.map((item) => item.category))].sort((a, b) => a.localeCompare(b));
  const items = approvedItems
    .filter((item) => !category || item.category === category)
    .filter((item) => !normalizedQuery || `${item.title} ${item.description} ${item.tags.join(" ")}`.toLowerCase().includes(normalizedQuery))
    .map((item) => toPublicItem(item, `/api/pornrock/media/${item.id}`))
    .filter((item): item is PublicContentItem => item !== null);
  const hasFilters = Boolean(query || category);

  return <>
    <SiteHeader isAdmin={Boolean(session)} />
    <main id="main-content" className={styles.catalogMain}>
      <section className={styles.hero} aria-labelledby="catalog-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}><span className={styles.eyebrowDot} /> THE LICENSED EDIT <span className={styles.eyebrowDivider}>/</span> VOL. 01</p>
          <h1 id="catalog-title">Find your next<br /><em>favorite story.</em></h1>
          <p className={styles.heroLead}>A considered catalog for grown-up curiosity. Every title is rights-reviewed, independently moderated, and chosen to be worth your time.</p>
          <div className={styles.heroActions}>
            <a className={styles.primaryButton} href="#discover">Explore the collection <Icon name="arrow" size={17} /></a>
            <a className={styles.textButton} href="#standards">How we publish <Icon name="arrow" size={15} /></a>
          </div>
          <div className={styles.heroProof}>
            <span className={styles.proofAvatars} aria-hidden="true"><i>18</i><i><Icon name="shield" size={15} /></i><i><Icon name="check" size={15} /></i></span>
            <span>Adult-only access <strong>·</strong> Rights-reviewed media</span>
          </div>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <div className={styles.artGrid} />
          <div className={styles.artOrbit}><span>18+</span></div>
          <div className={styles.artCard}><span className={styles.artCardLabel}>CURATED / 001</span><strong>Less noise.<br />More intention.</strong><span className={styles.artCardLine} /><small>LICENSED MEDIA, CLEARLY MODERATED</small></div>
          <span className={styles.artSpark}><Icon name="sparkles" size={28} /></span>
        </div>
      </section>

      <section id="discover" className={styles.discoverSection} aria-labelledby="discover-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>DISCOVER / CURATED FOR YOU</p><h2 id="discover-title">Browse the collection</h2></div>
          <span className={styles.resultCount}>{items.length} {items.length === 1 ? "title" : "titles"}<span> in this edit</span></span>
        </div>
        <form className={styles.searchPanel} action="/pornrock" method="get">
          <div className={styles.searchField}>
            <Icon name="search" size={20} className={styles.searchIcon} />
            <label htmlFor="catalog-search">Search the catalog</label>
            <input id="catalog-search" type="search" name="q" defaultValue={query} placeholder="Title, description, or tag" maxLength={100} />
          </div>
          <div className={styles.categoryField}>
            <label htmlFor="catalog-category">Category</label>
            <select id="catalog-category" name="category" defaultValue={category}>
              <option value="">All categories</option>
              {categories.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
            </select>
          </div>
          <button className={styles.primaryButton} type="submit">Apply filters <Icon name="arrow" size={16} /></button>
          {hasFilters && <Link className={styles.clearFilters} href={catalogPath("")}>Clear all</Link>}
        </form>
        {categories.length > 0 && <div className={styles.categoryChips} aria-label="Filter by category">
          <Link className={!category ? styles.categoryChipActive : styles.categoryChip} href={catalogPath(query)}>All</Link>
          {categories.map((entry) => <Link key={entry} className={category === entry ? styles.categoryChipActive : styles.categoryChip} href={catalogPath(query, entry)}>{entry}</Link>)}
        </div>}
        {items.length === 0 ? <EmptyState
          icon={hasFilters ? "search" : "sparkles"}
          title={hasFilters ? "No matches in this edit." : "The collection is being curated."}
          description={hasFilters ? "Try a broader search or clear the filters to see the full collection." : "Approved, rights-reviewed titles will appear here. New uploads and official API imports stay private until moderation is complete."}
          action={hasFilters ? <Link className={styles.secondaryButton} href={catalogPath("")}>Clear filters <Icon name="refresh" size={15} /></Link> : session ? <Link className={styles.secondaryButton} href="/pornrock/admin">Open moderation <Icon name="arrow" size={15} /></Link> : undefined}
        /> : <div className={styles.catalogGrid}>{items.map((item) => <CatalogCard key={item.id} item={item} />)}</div>}
      </section>

      <details className={styles.safetyDetails}>
        <summary><span><Icon name="shield" size={18} /> Safety tools</span><span className={styles.summaryHint}>Check a URL without visiting it <Icon name="chevron" size={16} /></span></summary>
        <div className={styles.safetyDetailsBody}><div><h3>Local URL screening</h3><p>Use the optional denylist to screen an external link. The check runs locally and never visits the submitted address.</p></div><UrlCheck /></div>
      </details>

      <section id="standards" className={styles.standardsSection} aria-labelledby="standards-title">
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>OUR STANDARDS / BY DESIGN</p><h2 id="standards-title">Publishing with intention</h2></div><p className={styles.sectionIntro}>A catalog should feel considered before it feels crowded.</p></div>
        <div className={styles.standardsGrid}>
          <article className={styles.standardCard}><span className={styles.standardNumber}>01</span><span className={styles.standardIcon}><Icon name="file" size={22} /></span><h3>Rights come first</h3><p>Every submission needs a rights holder and a license or ownership record before it can enter the queue.</p></article>
          <article className={styles.standardCard}><span className={styles.standardNumber}>02</span><span className={styles.standardIcon}><Icon name="shield" size={22} /></span><h3>People moderate people</h3><p>Independent reviewers check consent, adult-subject evidence, and license validity before publication.</p></article>
          <article className={styles.standardCard}><span className={styles.standardNumber}>03</span><span className={styles.standardIcon}><Icon name="lock" size={22} /></span><h3>Private by default</h3><p>Uploads stay outside the public catalog until approved. Access controls and audit history are built in.</p></article>
        </div>
      </section>
    </main>
    <SiteFooter />
  </>;
}
