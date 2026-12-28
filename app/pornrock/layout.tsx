import type { Metadata, Viewport } from "next";
import styles from "./pornrock.module.css";

export const metadata: Metadata = {
  title: "PornRock — Licensed media, clearly moderated",
  description: "A considered catalog for licensed media, with rights records, independent moderation, and adult-access controls.",
  other: { rating: "adult" },
};

export const viewport: Viewport = {
  themeColor: "#0c0b10",
  colorScheme: "dark",
};

export default function PornRockLayout({ children }: { children: React.ReactNode }) {
  return <div className={styles.page}>
    <a className={styles.skipLink} href="#main-content">Skip to main content</a>
    {children}
  </div>;
}
