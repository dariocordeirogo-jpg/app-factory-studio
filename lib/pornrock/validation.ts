import { isDeniedUrl } from "./denylist";
import type { AllowedMimeType, ContentInput, ContentItem, LicenseInfo, PublicContentItem } from "./types";

const MIME_EXTENSIONS: Record<AllowedMimeType, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseTags(value: unknown): string[] {
  const raw = Array.isArray(value) ? value.join(",") : typeof value === "string" ? value : "";
  return [...new Set(raw.split(",").map((tag) => cleanText(tag, 40).toLowerCase()).filter(Boolean))].slice(0, 12);
}

export function validateContentInput(value: Record<string, unknown>): { data?: ContentInput; errors: string[] } {
  const errors: string[] = [];
  const title = cleanText(value.title, 160);
  const description = cleanText(value.description, 5000);
  const category = cleanText(value.category, 80);
  const holder = cleanText(value.licenseHolder, 160);
  const reference = cleanText(value.licenseReference, 200);
  const consentReference = cleanText(value.consentReference, 200);
  const kind = value.licenseKind === "owned" ? "owned" : value.licenseKind === "licensed" ? "licensed" : null;
  const expiresAt = cleanText(value.licenseExpiresAt, 40);
  const rightsConfirmed = value.rightsConfirmed === true || value.rightsConfirmed === "true";
  const adultsConfirmed = value.adultsConfirmed === true || value.adultsConfirmed === "true";

  if (title.length < 3) errors.push("Title must contain at least 3 characters.");
  if (category.length < 2) errors.push("Category is required.");
  if (!kind) errors.push("License kind must be owned or licensed.");
  if (holder.length < 2) errors.push("Rights holder is required.");
  if (reference.length < 3) errors.push("A license or ownership record reference is required.");
  if (consentReference.length < 3) errors.push("A consent and age-record reference is required.");
  if (!rightsConfirmed) errors.push("Rights ownership or license must be confirmed.");
  if (!adultsConfirmed) errors.push("Confirmation that every depicted person is an adult is required.");
  if (expiresAt && !isDateOnly(expiresAt)) errors.push("License expiration must use YYYY-MM-DD.");

  const license: LicenseInfo = {
    kind: kind || "licensed",
    holder,
    reference,
    ...(expiresAt ? { expiresAt } : {}),
  };

  if (errors.length > 0) return { errors };
  return {
    errors,
    data: {
      title,
      description,
      category,
      tags: parseTags(value.tags),
      license,
      consentReference,
      rightsConfirmed,
      adultsConfirmed,
    },
  };
}

export function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function licenseCurrent(license: LicenseInfo, now = Date.now()): boolean {
  if (!license.expiresAt) return true;
  const expiration = new Date(`${license.expiresAt}T23:59:59.999Z`).getTime();
  return Number.isFinite(expiration) && expiration >= now;
}

export function detectMimeType(bytes: Uint8Array): AllowedMimeType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") return "video/mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  return null;
}

export function extensionForMime(mimeType: AllowedMimeType): string {
  return MIME_EXTENSIONS[mimeType];
}

export function mediaKind(mimeType: AllowedMimeType): "video" | "image" {
  return mimeType.startsWith("video/") ? "video" : "image";
}

export function ascii(bytes: Uint8Array, offset: number, length: number): string {
  return Array.from(bytes.slice(offset, offset + length)).map((byte) => String.fromCharCode(byte)).join("");
}

export function toPublicItem(item: ContentItem, mediaUrl: string): PublicContentItem | null {
  const mimeType = item.file?.mimeType || item.remoteMimeType;
  if (item.status !== "approved" || !licenseCurrent(item.license) || !mimeType) return null;
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    description: item.description,
    category: item.category,
    tags: item.tags,
    mediaUrl,
    mediaKind: mediaKind(mimeType),
    licenseHolder: item.license.holder,
    ...(item.provider ? {
      providerName: item.provider.name,
      ...(!isDeniedUrl(item.provider.canonicalUrl) ? { canonicalUrl: item.provider.canonicalUrl } : {}),
    } : {}),
  };
}
