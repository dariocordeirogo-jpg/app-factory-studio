import data from "./data/denied-domains.json";

export interface DenylistStatus {
  enabled: boolean;
  domains: number;
  source: string;
  sourceBlobSha: string;
  importedAt: string;
}

export function denylistEnabled(): boolean {
  return process.env.PORNROCK_DENYLIST_ENABLED === "true";
}

export function denylistStatus(): DenylistStatus {
  return {
    enabled: denylistEnabled(),
    domains: data.domains.length,
    source: data.source,
    sourceBlobSha: data.sourceBlobSha,
    importedAt: data.importedAt,
  };
}

export function deniedHostname(hostname: string, domains: string[] = data.domains): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/\.$/, "");
  return domains.some((domain) => normalized === domain || normalized.endsWith(`.${domain}`));
}

export function isDeniedUrl(value: string): boolean {
  if (!denylistEnabled()) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && deniedHostname(url.hostname);
  } catch {
    return false;
  }
}
