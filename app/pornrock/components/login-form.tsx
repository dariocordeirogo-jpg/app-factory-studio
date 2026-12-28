"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../pornrock.module.css";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  return (
    <main className={styles.gate}>
      <form className={styles.gateCard} onSubmit={submit}>
        <p className={styles.eyebrow}>PORNROCK · RESTRICTED</p>
        <h1>Administrator login</h1>
        <p className={styles.muted}>Access is limited to configured admin and moderator accounts.</p>
        <label className={styles.field}>Email<input type="email" name="email" autoComplete="username" required maxLength={200} /></label>
        <label className={styles.field}>Password<input type="password" name="password" autoComplete="current-password" required maxLength={500} /></label>
        <button className={styles.primary} disabled={loading} type="submit">{loading ? "Signing in…" : "Sign in"}</button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>
    </main>
  );
}
