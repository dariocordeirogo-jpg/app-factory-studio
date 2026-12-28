export type Role = "admin" | "moderator";
export type ContentStatus = "pending" | "approved" | "rejected" | "archived";
export type ContentSource = "upload" | "provider";
export type LicenseKind = "owned" | "licensed";
export type AllowedMimeType = "video/mp4" | "video/webm" | "image/jpeg" | "image/png" | "image/webp";

export interface SessionPayload {
  purpose: "session";
  sub: string;
  email: string;
  role: Role;
  exp: number;
}

export interface Account {
  email: string;
  role: Role;
}

export interface LicenseInfo {
  kind: LicenseKind;
  holder: string;
  reference: string;
  expiresAt?: string;
}

export interface ConsentRecord {
  reference: string;
  confirmedAt: string;
  allSubjectsAdults: true;
}

export interface MediaFile {
  originalName: string;
  storedName: string;
  mimeType: AllowedMimeType;
  size: number;
  sha256: string;
}

export interface ProviderRef {
  id: string;
  name: string;
  externalId: string;
  canonicalUrl: string;
}

export interface ContentItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  status: ContentStatus;
  source: ContentSource;
  createdBy: string;
  license: LicenseInfo;
  consent: ConsentRecord;
  file?: MediaFile;
  provider?: ProviderRef;
  remoteMediaUrl?: string;
  remoteMimeType?: AllowedMimeType;
  createdAt: string;
  updatedAt: string;
  moderatedBy?: string;
  moderatedAt?: string;
  moderationNote?: string;
}

export interface PublicContentItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  mediaUrl: string;
  mediaKind: "video" | "image";
  licenseHolder: string;
  providerName?: string;
  canonicalUrl?: string;
}

export interface ProviderConfig {
  id: string;
  name: string;
  endpoint: string;
  tokenEnv: string;
  enabled: boolean;
  createdAt: string;
  lastSyncAt?: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  targetId?: string;
  summary: string;
}

export interface Database {
  version: 1;
  items: ContentItem[];
  providers: ProviderConfig[];
  audit: AuditEntry[];
}

export interface ContentInput {
  title: string;
  description: string;
  category: string;
  tags: string[];
  license: LicenseInfo;
  consentReference: string;
  rightsConfirmed: boolean;
  adultsConfirmed: boolean;
}

export interface AdminBootstrap {
  email: string;
  role: Role;
  items: ContentItem[];
  providers: ProviderConfig[];
  audit: AuditEntry[];
  denylist: {
    enabled: boolean;
    domains: number;
    source: string;
    sourceBlobSha: string;
    importedAt: string;
  };
}
