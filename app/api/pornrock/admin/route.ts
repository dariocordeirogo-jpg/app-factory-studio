import { NextResponse } from "next/server";
import { requirePageSession, isSession, jsonError, noStore } from "@/lib/pornrock/http";
import { readDatabase } from "@/lib/pornrock/store";
import { denylistStatus } from "@/lib/pornrock/denylist";
import type { AdminBootstrap } from "@/lib/pornrock/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = requirePageSession(request, ["admin", "moderator"]);
  if (!isSession(session)) return noStore(session);
  const database = await readDatabase();
  const body: AdminBootstrap = {
    email: session.email,
    role: session.role,
    items: database.items,
    providers: database.providers,
    audit: database.audit.slice(0, 100),
    denylist: denylistStatus(),
  };
  return noStore(NextResponse.json(body));
}

export async function POST(request: Request) {
  return jsonError("Use the dedicated PornRock endpoints for mutations.", 405);
}
