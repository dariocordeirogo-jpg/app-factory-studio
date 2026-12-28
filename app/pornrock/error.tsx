"use client";

import { Brand, Icon } from "./components/ui";
import styles from "./pornrock.module.css";

export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main id="main-content" className={styles.adminLoading}>
    <div className={styles.loadingCard}><Brand /><span className={styles.emptyIcon}><Icon name="alert" size={25} /></span><h1>We couldn’t load this page</h1><p>The catalog is temporarily unavailable. Your privacy settings and moderation records have not been changed.</p><button type="button" className={styles.primaryButton} onClick={reset}><Icon name="refresh" size={16} /> Try again</button><a className={styles.exitLink} href="/pornrock">Return to the catalog <Icon name="arrow" size={14} /></a></div>
  </main>;
}
