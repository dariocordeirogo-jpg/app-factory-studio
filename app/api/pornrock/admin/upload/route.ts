import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { jsonError, noStore, requireSession } from "@/lib/pornrock/http";
import { saveMedia, removeMedia } from "@/lib/pornrock/media";
import { maxUploadBytes } from "@/lib/pornrock/config";
import { audit, updateDatabase } from "@/lib/pornrock/store";
import { detectMimeType, slugify, validateContentInput } from "@/lib/pornrock/validation";
import type { ContentItem } from "@/lib/pornrock/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const access = requireSession(request, ["admin", "moderator"]);
  if ("response" in access) return noStore(access.response);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("A multipart form body is required.", 400);
  }
  const file = form.get("file");
  if (!file || typeof file === "string") return jsonError("A media file is required.", 400);
  if (file.size <= 0 || file.size > maxUploadBytes()) return jsonError("Media file is empty or exceeds the configured size limit.", 413);
  const fields: Record<string, unknown> = {};
  for (const key of ["title", "description", "category", "tags", "licenseKind", "licenseHolder", "licenseReference", "licenseExpiresAt", "consentReference", "rightsConfirmed", "adultsConfirmed"]) {
    fields[key] = form.get(key);
  }
  const validated = validateContentInput(fields);
  if (!validated.data) return noStore(NextResponse.json({ errors: validated.errors }, { status: 422 }));
  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = detectMimeType(bytes);
  if (!detected || detected !== file.type) {
    return jsonError("The file content and declared MIME type must match an allowed MP4, WebM, JPEG, PNG, or WebP format.", 422);
  }
  const media = await saveMedia(bytes, file.name, detected);
  const id = randomUUID();
  const now = new Date().toISOString();
  const item: ContentItem = {
    id,
    title: validated.data.title,
    slug: `${slugify(validated.data.title) || "title"}-${id.slice(0, 8)}`,
    description: validated.data.description,
    category: validated.data.category,
    tags: validated.data.tags,
    status: "pending",
    source: "upload",
    createdBy: access.session.email,
    license: validated.data.license,
    consent: { reference: validated.data.consentReference, confirmedAt: now, allSubjectsAdults: true },
    file: media,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await updateDatabase((database) => {
      database.items.unshift(item);
      audit(database, access.session.email, "content.uploaded", `Uploaded “${item.title}” for moderation.`, item.id);
    });
  } catch (error) {
    await removeMedia(media.storedName);
    throw error;
  }
  return noStore(NextResponse.json({ item }, { status: 201 }));
}
