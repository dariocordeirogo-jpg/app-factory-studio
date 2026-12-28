import { NextResponse } from "next/server";
import { jsonError, noStore, requireSession } from "@/lib/pornrock/http";
import { allowlistedUrl } from "@/lib/pornrock/provider-url";
import { providerAllowlist } from "@/lib/pornrock/config";
import { audit, updateDatabase } from "@/lib/pornrock/store";
import { licenseCurrent } from "@/lib/pornrock/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = requireSession(request, ["admin", "moderator"]);
  if ("response" in access) return noStore(access.response);
  const { id } = await context.params;
  let body: { action?: unknown; note?: unknown };
  try {
    body = await request.json() as { action?: unknown; note?: unknown };
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  const action = body.action;
  if (action !== "approve" && action !== "reject" && action !== "archive" && action !== "pending") {
    return jsonError("Action must be approve, reject, archive, or pending.", 400);
  }
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  try {
    const item = await updateDatabase((database) => {
      const current = database.items.find((candidate) => candidate.id === id);
      if (!current) throw new Error("NOT_FOUND");
      if (action === "approve" && current.createdBy === access.session.email) throw new Error("SELF_APPROVAL");
      if (action === "approve" && !licenseCurrent(current.license)) throw new Error("LICENSE_EXPIRED");
      if (action === "approve" && !current.file && (!current.remoteMediaUrl || !current.remoteMimeType || !allowlistedUrl(current.remoteMediaUrl, providerAllowlist()))) {
        throw new Error("MEDIA_INVALID");
      }
      current.status = action === "approve" ? "approved" : action === "reject" ? "rejected" : action === "archive" ? "archived" : "pending";
      current.moderatedBy = access.session.email;
      current.moderatedAt = new Date().toISOString();
      current.moderationNote = note;
      current.updatedAt = new Date().toISOString();
      audit(database, access.session.email, `content.${current.status}`, `Moderation changed “${current.title}” to ${current.status}.`, current.id);
      return current;
    });
    return noStore(NextResponse.json({ item }));
  } catch (error) {
    const message = (error as Error).message;
    if (message === "NOT_FOUND") return jsonError("Content not found.", 404);
    if (message === "SELF_APPROVAL") return jsonError("The uploader cannot approve their own content; independent moderation is required.", 403);
    if (message === "LICENSE_EXPIRED") return jsonError("The license is expired or invalid.", 422);
    if (message === "MEDIA_INVALID") return jsonError("Approved content needs a valid private upload or allowlisted provider media.", 422);
    throw error;
  }
}
