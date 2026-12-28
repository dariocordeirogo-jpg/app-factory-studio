"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Brand, Icon, Spinner } from "./ui";
import styles from "../pornrock.module.css";

export function AgeGate() {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function confirmAge(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed) return;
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

  return <main id="main-content" className={styles.gatePage}>
    <section className={styles.gateLayout} aria-labelledby="age-gate-title">
      <div className={styles.gateStory}>
        <Brand />
        <div className={styles.gateStoryCopy}>
          <p className={styles.eyebrow}>A MORE CONSIDERED CATALOG</p>
          <h1>Good taste.<br /><em>Clear boundaries.</em></h1>
          <p>PornRock is a space for licensed media and intentional discovery. We put rights, consent, and thoughtful moderation before volume.</p>
          <ul className={styles.trustList}>
            <li><span><Icon name="check" size={15} /></span>Rights-reviewed submissions</li>
            <li><span><Icon name="check" size={15} /></span>Independent human moderation</li>
            <li><span><Icon name="check" size={15} /></span>Private until approved</li>
          </ul>
        </div>
        <div className={styles.gateArt} aria-hidden="true"><div className={styles.gateArtRing}><span>18+</span></div><span className={styles.gateArtCaption}>CURIOUS MINDS. CLEAR CONSENT.</span></div>
        <p className={styles.gateStoryFooter}>PORNROCK / LICENSED MEDIA / EST. 2026</p>
      </div>
      <div className={styles.gateFormSide}>
        <div className={styles.gateMobileBrand}><Brand compact /></div>
        <form className={styles.gateCard} onSubmit={confirmAge}>
          <div className={styles.gateCardTop}><span className={styles.agePill}>18+</span><span className={styles.gateStep}>ACCESS CHECK / 01</span></div>
          <p className={styles.eyebrow}>BEFORE YOU ENTER</p>
          <h2 id="age-gate-title">Are you of legal age?</h2>
          <p className={styles.gateDescription}>This catalog is intended only for adults where adult media is legal. Please confirm that you meet the age requirement in your jurisdiction.</p>
          <label className={styles.consentCheck}>
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} required />
            <span className={styles.customCheckbox}><Icon name="check" size={13} /></span>
            <span>I confirm that I am at least 18 years old and legally permitted to view this material where I live.</span>
          </label>
          <button className={styles.primaryButton} type="submit" disabled={!confirmed || loading}>
            {loading ? <Spinner label="Checking age confirmation" /> : <>Enter the catalog <Icon name="arrow" size={17} /></>}
          </button>
          {!confirmed && <p className={styles.fieldHint}>Select the confirmation above to continue.</p>}
          {error && <p className={styles.errorMessage} role="alert"><Icon name="alert" size={16} />{error}</p>}
          <div className={styles.gateDivider}><span>YOUR PRIVACY MATTERS</span></div>
          <p className={styles.gatePrivacy}><Icon name="lock" size={15} /> This is a self-attestation, not independent age verification. No identity documents are collected here.</p>
          <a className={styles.exitLink} href="https://www.google.com" rel="noreferrer">Leave this site <Icon name="external" size={14} /></a>
        </form>
        <p className={styles.gateLegal}>By entering, you agree to use this catalog responsibly and in accordance with applicable law.</p>
      </div>
    </section>
  </main>;
}
