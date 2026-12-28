import type { PublicContentItem } from "@/lib/pornrock/types";
import { Icon } from "./ui";
import styles from "../pornrock.module.css";

export function CatalogCard({ item }: { item: PublicContentItem }) {
  return <article className={styles.catalogCard}>
    <div className={styles.cardMedia}>
      {item.mediaKind === "video" ? <video controls preload="none" src={item.mediaUrl} aria-label={`${item.title} video`}>Your browser does not support video.</video> : <a href={item.mediaUrl} target="_blank" rel="noreferrer" className={styles.imageLink} aria-label={`Open ${item.title} image`}><img src={item.mediaUrl} alt={item.title} loading="lazy" decoding="async" /></a>}
      <span className={styles.ageBadge}>18+</span>
      <span className={styles.formatBadge}>{item.mediaKind === "video" ? "VIDEO" : "IMAGE"}</span>
    </div>
    <div className={styles.cardContent}>
      <div className={styles.cardMeta}><span>{item.category}</span><span className={styles.licensedLabel}><Icon name="check" size={12} /> Licensed</span></div>
      <h3>{item.title}</h3>
      {item.description && <p className={styles.cardDescription}>{item.description}</p>}
      {item.tags.length > 0 && <div className={styles.tags} aria-label="Tags">{item.tags.slice(0, 4).map((tag) => <span key={tag}>#{tag}</span>)}</div>}
      <div className={styles.cardFooter}>
        <span className={styles.rightsHolder}><Icon name="shield" size={14} /><span>{item.licenseHolder}{item.providerName ? ` · ${item.providerName}` : ""}</span></span>
        {item.canonicalUrl && <a className={styles.sourceLink} href={item.canonicalUrl} target="_blank" rel="nofollow noreferrer">Source <Icon name="external" size={13} /></a>}
      </div>
    </div>
  </article>;
}
