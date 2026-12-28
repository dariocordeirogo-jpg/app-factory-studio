import { cookies } from "next/headers";
import { AGE_COOKIE, SESSION_COOKIE, sessionSecret } from "./config";
import { accountRole } from "./auth";
import { verifyAgeToken, verifySessionToken } from "./session";
import type { SessionPayload } from "./types";

export async function currentSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const session = verifySessionToken(store.get(SESSION_COOKIE)?.value, sessionSecret());
  if (!session || accountRole(session.email) !== session.role) return null;
  return session;
}

export async function currentAgeAttestation(): Promise<boolean> {
  const store = await cookies();
  return verifyAgeToken(store.get(AGE_COOKIE)?.value, sessionSecret());
}
