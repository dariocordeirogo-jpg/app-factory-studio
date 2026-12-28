import { isDeniedUrl } from "./denylist";

export function normalizedOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function allowlistedUrl(value: string, allowlist: string[]): URL | null {
  const url = normalizedUrl(value);
  if (!url) return null;
  const allowed = allowlist.map(normalizedOrigin).filter((origin): origin is string => Boolean(origin));
  if (!allowed.includes(url.origin) || isDeniedUrl(url.toString())) return null;
  return url;
}

export function normalizedUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

export function validTokenEnvironmentName(value: string): boolean {
  return /^PORNROCK_PROVIDER_[A-Z0-9_]{1,80}$/.test(value);
}
