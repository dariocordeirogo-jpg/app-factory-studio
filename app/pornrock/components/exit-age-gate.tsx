"use client";

import { useRouter } from "next/navigation";
import styles from "../pornrock.module.css";

export function ExitAgeGate() {
  const router = useRouter();
  async function exit() {
    await fetch("/api/pornrock/age-gate", { method: "DELETE" });
    router.refresh();
  }
  return <button className={styles.linkButton} onClick={exit}>Exit 18+ area</button>;
}
