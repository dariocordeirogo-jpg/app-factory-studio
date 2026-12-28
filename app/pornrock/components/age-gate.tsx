"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../pornrock.module.css";

export function AgeGate() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function confirmAge() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/pornrock/age-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed: true }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Age confirmation failed.");
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.gate}>
      <section className={styles.gateCard}>
        <p className={styles.eyebrow}>PORNROCK · 18+</p>
        <h1>Adults only</h1>
        <p>This catalog is intended only for adults where adult media is legal. By entering, you confirm that you are at least 18 years old and legally permitted to view this material in your jurisdiction.</p>
        <p className={styles.muted}>This self-attestation is not a substitute for age assurance required by applicable law.</p>
        <button className={styles.primary} onClick={confirmAge} disabled={loading}>{loading ? "Checking…" : "I am 18 or older — Enter"}</button>
        <a className={styles.secondaryLink} href="https://www.google.com" rel="noreferrer">Exit</a>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </main>
  );
}
