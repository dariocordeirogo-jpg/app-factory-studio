import { NextResponse } from "next/server";
import { publicOrigin } from "./config";
import { requestSession } from "./auth";
import type { Role, SessionPayload } from "./types";

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(publicOrigin(request)).origin;
  } catch {
    return false;
  }
}

export function requireSession(request: Request, roles: Role[]): { session: SessionPayload } | { response: NextResponse } {
  if (!sameOrigin(request)) return { response: jsonError("Request origin is not allowed.", 403) };
  const session = requestSession(request);
  if (!session) return { response: jsonError("Authentication is required.", 401) };
  if (!roles.includes(session.role)) return { response: jsonError("Your role does not permit this action.", 403) };
  return { session };
}

export function requirePageSession(request: Request, roles: Role[]): SessionPayload | NextResponse {
  const session = requestSession(request);
  if (!session) return jsonError("Authentication is required.", 401);
  if (!roles.includes(session.role)) return jsonError("Your role does not permit this action.", 403);
  return session;
}

export function isSession(value: SessionPayload | NextResponse): value is SessionPayload {
  return !(value instanceof NextResponse);
}

export function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
