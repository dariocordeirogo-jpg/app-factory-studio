import { NextResponse } from "next/server";
import { jsonError, noStore, requireSession } from "@/lib/pornrock/http";
import { audit, updateDatabase } from "@/lib/pornrock/store";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = requireSession(request, ["admin"]);
  if ("response" in access) return noStore(access.response);
  const { id } = await context.params;
  let body: { enabled?: unknown };
  try {
    body = await request.json() as { enabled?: unknown };
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  if (typeof body.enabled !== "boolean") return jsonError("The enabled field must be boolean.", 400);
  const enabled = body.enabled;
  try {
    const provider = await updateDatabase((database) => {
      const current = database.providers.find((candidate) => candidate.id === id);
      if (!current) throw new Error("NOT_FOUND");
      current.enabled = enabled;
      audit(database, access.session.email, enabled ? "provider.enabled" : "provider.disabled", `${enabled ? "Enabled" : "Disabled"} provider “${current.name}”.`, current.id);
      return current;
    });
    return noStore(NextResponse.json({ provider }));
  } catch (error) {
    if ((error as Error).message === "NOT_FOUND") return jsonError("Provider not found.", 404);
    throw error;
  }
}
