import Link from "next/link";
import { Brand, Icon } from "./ui";
import { ExitAgeGate } from "./exit-age-gate";
import styles from "../pornrock.module.css";

export function SiteHeader({ isAdmin }: { isAdmin: boolean }) {
  return <header className={styles.siteHeader}>
    <div className={styles.headerInner}>
      <Brand />
      <nav className={styles.mainNav} aria-label="Main navigation">
        <a className={styles.navLink} href="#discover">Discover</a>
        <a className={styles.navLink} href="#standards">Our standards</a>
        {isAdmin && <Link className={styles.adminLink} href="/pornrock/admin"><Icon name="lock" size={15} /> Studio</Link>}
        <ExitAgeGate />
      </nav>
    </div>
  </header>;
}
