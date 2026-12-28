import { jsonError } from "@/lib/pornrock/http";
import { requestHasAgeAttestation } from "@/lib/pornrock/auth";
import { providerAllowlist } from "@/lib/pornrock/config";
import { mediaStream } from "@/lib/pornrock/media";
import { allowlistedUrl } from "@/lib/pornrock/provider-url";
import { findItem } from "@/lib/pornrock/store";
import { licenseCurrent } from "@/lib/pornrock/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!requestHasAgeAttestation(request)) return jsonError("Age confirmation is required.", 403);
  const { id } = await context.params;
  const item = await findItem(id);
  if (!item || item.status !== "approved" || !licenseCurrent(item.license)) return jsonError("Media not found.", 404);
  if (item.remoteMediaUrl && item.remoteMimeType) {
    const remote = allowlistedUrl(item.remoteMediaUrl, providerAllowlist());
    if (!remote) return jsonError("Media URL is not allowlisted.", 403);
    const response = NextResponse.redirect(remote, 302);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }
  if (!item.file) return jsonError("Media not found.", 404);
  try {
    const media = await mediaStream(item.file.storedName, request.headers.get("range"));
    if (media.status === 416 || !media.stream) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${media.size}`, "Cache-Control": "private, no-store" } });
    }
    const headers = new Headers({
      "Content-Type": item.file.mimeType,
      "Content-Length": String(media.end - media.start + 1),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Disposition": `inline; filename="media.${item.file.storedName.split(".").pop()}"`,
    });
    if (media.status === 206) headers.set("Content-Range", `bytes ${media.start}-${media.end}/${media.size}`);
    return new Response(media.stream, { status: media.status, headers });
  } catch {
    return jsonError("Media not found.", 404);
  }
}
