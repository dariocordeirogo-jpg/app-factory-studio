import { verifyPassword } from "./password";
import type { Account, Role, SessionPayload } from "./types";
import { SESSION_COOKIE, sessionSecret } from "./config";
import { verifySessionToken, verifyAgeToken } from "./session";
import { AGE_COOKIE } from "./config";

interface EnvironmentAccount extends Account {
  passwordHash: string;
}

export function configuredAccounts(): EnvironmentAccount[] {
  const accounts: EnvironmentAccount[] = [];
  const adminEmail = process.env.PORNROCK_ADMIN_EMAIL?.trim().toLowerCase();
  const adminHash = process.env.PORNROCK_ADMIN_PASSWORD_HASH?.trim();
  if (adminEmail && adminHash) accounts.push({ email: adminEmail, role: "admin", passwordHash: adminHash });
  const moderatorEmail = process.env.PORNROCK_MODERATOR_EMAIL?.trim().toLowerCase();
  const moderatorHash = process.env.PORNROCK_MODERATOR_PASSWORD_HASH?.trim();
  if (moderatorEmail && moderatorHash) {
    accounts.push({ email: moderatorEmail, role: "moderator", passwordHash: moderatorHash });
  }
  return accounts;
}

export function authenticate(email: string, password: string): Account | null {
  const normalized = email.trim().toLowerCase();
  const account = configuredAccounts().find((candidate) => candidate.email === normalized);
  if (!account || !verifyPassword(password, account.passwordHash)) return null;
  return { email: account.email, role: account.role };
}

export function cookieValue(request: Request, name: string): string | undefined {
  const cookies = request.headers.get("cookie") || "";
  for (const part of cookies.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

export function requestSession(request: Request): SessionPayload | null {
  const session = verifySessionToken(cookieValue(request, SESSION_COOKIE), sessionSecret());
  if (!session || accountRole(session.email) !== session.role) return null;
  return session;
}

export function requestHasAgeAttestation(request: Request): boolean {
  return verifyAgeToken(cookieValue(request, AGE_COOKIE), sessionSecret());
}

export function accountRole(email: string): Role | null {
  return configuredAccounts().find((account) => account.email === email.toLowerCase())?.role ?? null;
}
