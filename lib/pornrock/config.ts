import path from "node:path";

export const SESSION_COOKIE = "pornrock_session";
export const AGE_COOKIE = "pornrock_age";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const AGE_TTL_MS = 24 * 60 * 60 * 1000;

export function dataDirectory(): string {
  return path.resolve(process.env.PORNROCK_DATA_DIR || path.join(process.cwd(), ".pornrock-data"));
}

export function sessionSecret(): string | null {
  const secret = process.env.PORNROCK_SESSION_SECRET || "";
  return secret.length >= 32 ? secret : null;
}

export function publicOrigin(request: Request): string {
  return process.env.PORNROCK_PUBLIC_ORIGIN || new URL(request.url).origin;
}

export function maxUploadBytes(): number {
  const configured = Number(process.env.PORNROCK_MAX_UPLOAD_BYTES || 200 * 1024 * 1024);
  return Number.isSafeInteger(configured) && configured > 0 ? configured : 200 * 1024 * 1024;
}

export function providerAllowlist(): string[] {
  return (process.env.PORNROCK_PROVIDER_ALLOWLIST || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function secureCookies(): boolean {
  return process.env.NODE_ENV === "production";
}
