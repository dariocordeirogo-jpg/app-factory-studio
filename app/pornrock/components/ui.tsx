import Link from "next/link";
import type { ReactNode } from "react";
import styles from "../pornrock.module.css";

export type IconName =
  | "arrow"
  | "shield"
  | "search"
  | "check"
  | "lock"
  | "logout"
  | "chevron"
  | "sparkles"
  | "upload"
  | "clock"
  | "collection"
  | "audit"
  | "provider"
  | "external"
  | "eye"
  | "eyeOff"
  | "alert"
  | "file"
  | "plus"
  | "refresh";

export function Icon({ name, size = 18, className = "" }: { name: IconName; size?: number; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    shield: <><path d="M12 3 5 6v5c0 4.6 2.9 8.1 7 10 4.1-1.9 7-5.4 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    lock: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    logout: <><path d="M10 5H5v14h5" /><path d="M14 8l4 4-4 4" /><path d="M8 12h10" /></>,
    chevron: <path d="m7 9 5 5 5-5" />,
    sparkles: <><path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4L12 3Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /><path d="m5 14 .7 2.3L8 17l-2.3.7L5 20l-.7-2.3L2 17l2.3-.7L5 14Z" /></>,
    upload: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M5 15v4h14v-4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    collection: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 4v16M4 9h4M4 15h4" /></>,
    audit: <><path d="M6 3h12v18H6z" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
    provider: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></>,
    external: <><path d="M14 4h6v6" /><path d="m20 4-9 9" /><path d="M18 13v6H5V6h6" /></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.5" /></>,
    eyeOff: <><path d="m3 3 18 18" /><path d="M10.6 6.1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.8M6.2 6.2C3.4 8 2 12 2 12s3.5 6 10 6c1.6 0 3-.4 4.2-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
    alert: <><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v5M12 17h.01" /></>,
    file: <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v5h5M9 12h6M9 16h6" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M6.1 8a7 7 0 0 1 11.8-1L20 12M4 12l2.1 5a7 7 0 0 0 11.8-1" /></>,
  };
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/pornrock" className={styles.brand} aria-label="PornRock home">
    <span className={styles.brandMark} aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M10 24V8h7a5 5 0 0 1 0 10h-7m0-5h7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="23" cy="24" r="2" fill="currentColor" /></svg></span>
    <span className={styles.brandType}>pornrock<span className={styles.brandDot}>.</span>{!compact && <small>LICENSED MEDIA</small>}</span>
  </Link>;
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span className={styles.spinner} role="status" aria-label={label} />;
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={styles.statusBadge} data-status={status}>{status}</span>;
}

export function EmptyState({ icon = "sparkles", title, description, action }: { icon?: IconName; title: string; description: string; action?: ReactNode }) {
  return <div className={styles.emptyState}>
    <span className={styles.emptyIcon}><Icon name={icon} size={26} /></span>
    <h3>{title}</h3>
    <p>{description}</p>
    {action && <div className={styles.emptyAction}>{action}</div>}
  </div>;
}
