import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { jsonError, noStore, requireSession } from "@/lib/pornrock/http";
import { validateProviderInput } from "@/lib/pornrock/providers";
import { audit, updateDatabase } from "@/lib/pornrock/store";
import type { ProviderConfig } from "@/lib/pornrock/types";

export async function POST(request: Request) {
  const access = requireSession(request, ["admin"]);
  if ("response" in access) return noStore(access.response);
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  const validated = validateProviderInput(body);
  if (!validated.data) return noStore(NextResponse.json({ errors: validated.errors }, { status: 422 }));
  const provider: ProviderConfig = {
    id: randomUUID(),
    ...validated.data,
    enabled: false,
    createdAt: new Date().toISOString(),
  };
  await updateDatabase((database) => {
    database.providers.unshift(provider);
    audit(database, access.session.email, "provider.created", `Added disabled provider “${provider.name}”.`, provider.id);
  });
  return noStore(NextResponse.json({ provider }, { status: 201 }));
}
