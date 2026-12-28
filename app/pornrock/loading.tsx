import { Brand, Spinner } from "./components/ui";
import styles from "./pornrock.module.css";

export default function Loading() {
  return <main id="main-content" className={styles.adminLoading}>
    <div className={styles.loadingCard}><Brand /><Spinner label="Loading PornRock" /><h1>Curating the experience…</h1><p>Preparing the catalog and your privacy controls.</p><div className={styles.loadingSkeleton} aria-hidden="true"><span /><span /><span /></div></div>
  </main>;
}
