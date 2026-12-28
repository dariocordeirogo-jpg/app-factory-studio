import { Brand, Icon } from "./ui";
import styles from "../pornrock.module.css";

export function SiteFooter() {
  return <footer className={styles.siteFooter}>
    <div className={styles.footerInner}>
      <div className={styles.footerBrand}><Brand compact /><p>Licensed media, clearly moderated.</p></div>
      <div className={styles.footerMeta}><span><Icon name="shield" size={15} /> Rights-reviewed</span><span>18+ only</span><span>No third-party scraping</span></div>
    </div>
    <div className={styles.footerBottom}><span>© PornRock</span><span>Self-attestation is not a substitute for legally required age assurance.</span></div>
  </footer>;
}
