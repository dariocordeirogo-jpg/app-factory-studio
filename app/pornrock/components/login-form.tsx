"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Brand, Icon, Spinner } from "./ui";
import styles from "../pornrock.module.css";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/pornrock/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Login failed.");
      router.replace("/pornrock/admin");
      router.refresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return <main id="main-content" className={styles.gatePage}>
    <section className={styles.gateLayout} aria-labelledby="login-title">
      <div className={styles.gateStory}>
        <Brand />
        <div className={styles.gateStoryCopy}>
          <p className={styles.eyebrow}>PORNROCK / STUDIO</p>
          <h1>Behind every<br /><em>good edit.</em></h1>
          <p>A focused workspace for the people who review rights, moderate submissions, and keep the collection thoughtful.</p>
          <ul className={styles.trustList}>
            <li><span><Icon name="check" size={15} /></span>Role-based access</li>
            <li><span><Icon name="check" size={15} /></span>Independent moderation</li>
            <li><span><Icon name="check" size={15} /></span>Auditable decisions</li>
          </ul>
        </div>
        <div className={styles.gateArt} aria-hidden="true"><div className={styles.gateArtRing}><Icon name="lock" size={42} /></div><span className={styles.gateArtCaption}>CAREFUL HANDS. CLEAR RECORDS.</span></div>
        <p className={styles.gateStoryFooter}>RESTRICTED WORKSPACE / AUTHORIZED TEAM ONLY</p>
      </div>
      <div className={styles.gateFormSide}>
        <div className={styles.gateMobileBrand}><Brand compact /></div>
        <form className={styles.gateCard} onSubmit={submit}>
          <div className={styles.gateCardTop}><span className={styles.agePill}><Icon name="lock" size={14} /></span><span className={styles.gateStep}>STUDIO / SIGN IN</span></div>
          <p className={styles.eyebrow}>WELCOME BACK</p>
          <h2 id="login-title">Sign in to the studio</h2>
          <p className={styles.gateDescription}>Use your configured administrator or moderator account. Access is limited to authorized team members.</p>
          <div className={styles.loginFields}>
            <label className={styles.field} htmlFor="login-email"><span>Email address</span><input id="login-email" type="email" name="email" autoComplete="username" required maxLength={200} placeholder="you@example.com" /></label>
            <div className={styles.field}><label htmlFor="login-password">Password</label><span className={styles.passwordField}><input id="login-password" type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" required maxLength={500} placeholder="Enter your password" /><button type="button" className={styles.passwordToggle} onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eyeOff" : "eye"} size={18} /></button></span></div>
          </div>
          <button className={styles.primaryButton} disabled={loading} type="submit">{loading ? <Spinner label="Signing in" /> : <>Sign in to Studio <Icon name="arrow" size={17} /></>}</button>
          {error && <p className={styles.errorMessage} role="alert"><Icon name="alert" size={16} />{error}</p>}
          <div className={styles.gateDivider}><span>SECURE ACCESS</span></div>
          <p className={styles.gatePrivacy}><Icon name="shield" size={15} /> Sessions expire automatically. Always sign out on shared devices.</p>
          <Link className={styles.exitLink} href="/pornrock"><Icon name="arrow" size={14} /> Back to the catalog</Link>
        </form>
        <p className={styles.gateLegal}>Authorized use only. Activity is recorded in the moderation audit trail.</p>
      </div>
    </section>
  </main>;
}
