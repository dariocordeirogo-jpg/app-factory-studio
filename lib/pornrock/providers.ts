import { randomUUID } from "node:crypto";
import { providerAllowlist } from "./config";
import { allowlistedUrl, validTokenEnvironmentName } from "./provider-url";
import { cleanText, detectMimeType, isDateOnly, parseTags } from "./validation";
import type { AllowedMimeType, ContentItem, ProviderConfig } from "./types";

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MIME_TYPES: AllowedMimeType[] = ["video/mp4", "video/webm", "image/jpeg", "image/png", "image/webp"];

interface ProviderFeedItem {
  externalId: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  canonicalUrl: string;
  mediaUrl: string;
  mimeType: AllowedMimeType;
  license: {
    kind: "licensed";
    holder: string;
    reference: string;
    expiresAt?: string;
  };
  consent: {
    reference: string;
    confirmedAt: string;
    allSubjectsAdults: true;
  };
}

export function validateProviderInput(value: Record<string, unknown>): { data?: Pick<ProviderConfig, "name" | "endpoint" | "tokenEnv">; errors: string[] } {
  const name = cleanText(value.name, 100);
  const endpoint = cleanText(value.endpoint, 2000);
  const tokenEnv = cleanText(value.tokenEnv, 100);
  const errors: string[] = [];
  if (name.length < 2) errors.push("Provider name is required.");
  if (!allowlistedUrl(endpoint, providerAllowlist())) {
    errors.push("Endpoint must be an HTTPS origin explicitly present in PORNROCK_PROVIDER_ALLOWLIST.");
  }
  if (!validTokenEnvironmentName(tokenEnv)) {
    errors.push("Token environment name must start with PORNROCK_PROVIDER_ and contain only uppercase letters, digits, and underscores.");
  }
  if (errors.length > 0) return { errors };
  return { data: { name, endpoint, tokenEnv }, errors };
}

export async function fetchProviderFeed(provider: ProviderConfig): Promise<ProviderFeedItem[]> {
  if (!provider.enabled) throw new Error("Provider is disabled.");
  const endpoint = allowlistedUrl(provider.endpoint, providerAllowlist());
  if (!endpoint) throw new Error("Provider endpoint is not allowlisted.");
  const token = process.env[provider.tokenEnv];
  if (!token) throw new Error(`Environment variable ${provider.tokenEnv} is not configured.`);
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Provider returned HTTP ${response.status}.`);
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) throw new Error("Provider response must be JSON.");
  const length = Number(response.headers.get("content-length") || 0);
  if (length > MAX_RESPONSE_BYTES) throw new Error("Provider response is too large.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Provider response has no body.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw new Error("Provider response is too large.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { items?: unknown };
  if (!Array.isArray(parsed.items) || parsed.items.length > 200) throw new Error("Provider feed must contain an items array with at most 200 entries.");
  return parsed.items.map((item, index) => parseFeedItem(item, index));
}

function parseFeedItem(value: unknown, index: number): ProviderFeedItem {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Feed item ${index + 1} must be an object.`);
  const raw = value as Record<string, unknown>;
  const license = raw.license && typeof raw.license === "object" ? raw.license as Record<string, unknown> : {};
  const consent = raw.consent && typeof raw.consent === "object" ? raw.consent as Record<string, unknown> : {};
  const externalId = cleanText(raw.externalId, 160);
  const title = cleanText(raw.title, 160);
  const category = cleanText(raw.category, 80);
  const canonicalUrl = cleanText(raw.canonicalUrl, 2000);
  const mediaUrl = cleanText(raw.mediaUrl, 2000);
  const mimeType = cleanText(raw.mimeType, 40) as AllowedMimeType;
  const holder = cleanText(license.holder, 160);
  const reference = cleanText(license.reference, 200);
  const consentReference = cleanText(consent.reference, 200);
  const confirmedAt = cleanText(consent.confirmedAt, 40);
  const expiresAt = cleanText(license.expiresAt, 40);
  if (externalId.length < 1 || title.length < 3 || category.length < 2) throw new Error(`Feed item ${index + 1} lacks required metadata.`);
  if (!allowlistedUrl(canonicalUrl, providerAllowlist()) || !allowlistedUrl(mediaUrl, providerAllowlist())) {
    throw new Error(`Feed item ${index + 1} contains a URL outside the provider allowlist.`);
  }
  if (!MIME_TYPES.includes(mimeType)) throw new Error(`Feed item ${index + 1} has an unsupported media type.`);
  if (license.kind !== "licensed" || holder.length < 2 || reference.length < 3) throw new Error(`Feed item ${index + 1} lacks license evidence.`);
  if (consentReference.length < 3 || consent.allSubjectsAdults !== true || Number.isNaN(Date.parse(confirmedAt))) {
    throw new Error(`Feed item ${index + 1} lacks consent and adult-subject evidence.`);
  }
  if (expiresAt && !isDateOnly(expiresAt)) throw new Error(`Feed item ${index + 1} has an invalid license expiration.`);
  return {
    externalId,
    title,
    description: cleanText(raw.description, 5000),
    category,
    tags: parseTags(raw.tags),
    canonicalUrl,
    mediaUrl,
    mimeType,
    license: { kind: "licensed", holder, reference, ...(expiresAt ? { expiresAt } : {}) },
    consent: { reference: consentReference, confirmedAt: new Date(confirmedAt).toISOString(), allSubjectsAdults: true },
  };
}

export function importedContent(provider: ProviderConfig, feedItem: ProviderFeedItem, actor: string): ContentItem {
  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    title: feedItem.title,
    slug: "",
    description: feedItem.description,
    category: feedItem.category,
    tags: feedItem.tags,
    status: "pending",
    source: "provider",
    createdBy: actor,
    license: feedItem.license,
    consent: feedItem.consent,
    provider: { id: provider.id, name: provider.name, externalId: feedItem.externalId, canonicalUrl: feedItem.canonicalUrl },
    remoteMediaUrl: feedItem.mediaUrl,
    remoteMimeType: feedItem.mimeType,
    createdAt: now,
    updatedAt: now,
  };
}

export function assertedMimeType(bytes: Uint8Array, declared: string): AllowedMimeType | null {
  const detected = detectMimeType(bytes);
  return detected && detected === declared ? detected : null;
}
