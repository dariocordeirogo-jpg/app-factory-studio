"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon, Spinner } from "./ui";
import styles from "../pornrock.module.css";

export function ExitAgeGate() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function exit() {
    setBusy(true);
    try {
      await fetch("/api/pornrock/age-gate", { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return <button type="button" className={styles.exitButton} onClick={() => void exit()} disabled={busy} aria-label="Exit the 18+ area">
    {busy ? <Spinner label="Exiting" /> : <Icon name="logout" size={16} />}<span>Exit</span>
  </button>;
}
