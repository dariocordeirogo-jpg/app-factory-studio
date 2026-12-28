import { NextResponse } from "next/server";
import { jsonError, noStore, requireSession } from "@/lib/pornrock/http";
import { fetchProviderFeed, importedContent } from "@/lib/pornrock/providers";
import { allowlistedUrl } from "@/lib/pornrock/provider-url";
import { providerAllowlist } from "@/lib/pornrock/config";
import { findProvider, audit, updateDatabase } from "@/lib/pornrock/store";
import { slugify } from "@/lib/pornrock/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = requireSession(request, ["admin"]);
  if ("response" in access) return noStore(access.response);
  const { id } = await context.params;
  const provider = await findProvider(id);
  if (!provider) return jsonError("Provider not found.", 404);
  if (!allowlistedUrl(provider.endpoint, providerAllowlist())) return jsonError("Provider endpoint is not allowlisted.", 403);
  try {
    const feed = await fetchProviderFeed(provider);
    const result = await updateDatabase((database) => {
      const current = database.providers.find((candidate) => candidate.id === id);
      if (!current) throw new Error("NOT_FOUND");
      let imported = 0;
      let duplicates = 0;
      for (const entry of feed) {
        if (database.items.some((item) => item.provider?.id === id && item.provider.externalId === entry.externalId)) {
          duplicates += 1;
          continue;
        }
        const item = importedContent(current, entry, access.session.email);
        item.slug = `${slugify(item.title) || "title"}-${item.id.slice(0, 8)}`;
        database.items.unshift(item);
        imported += 1;
      }
      current.lastSyncAt = new Date().toISOString();
      audit(database, access.session.email, "provider.synced", `Official API sync for “${current.name}”: ${imported} imported, ${duplicates} duplicates; all imports pending moderation.`, current.id);
      return { imported, duplicates };
    });
    return noStore(NextResponse.json(result));
  } catch (error) {
    if ((error as Error).message === "NOT_FOUND") return jsonError("Provider not found.", 404);
    return jsonError((error as Error).message, 502);
  }
}
