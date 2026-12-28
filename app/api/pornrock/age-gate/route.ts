import { NextResponse } from "next/server";
import { AGE_COOKIE, AGE_TTL_MS, secureCookies, sessionSecret } from "@/lib/pornrock/config";
import { jsonError, noStore, sameOrigin } from "@/lib/pornrock/http";
import { createAgeToken } from "@/lib/pornrock/session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin is not allowed.", 403);
  const secret = sessionSecret();
  if (!secret) return jsonError("Age attestation is not configured.", 503);
  let body: { confirmed?: unknown };
  try {
    body = await request.json() as { confirmed?: unknown };
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  if (body.confirmed !== true) return jsonError("Age confirmation is required.", 400);
  const response = noStore(NextResponse.json({ ok: true }));
  response.cookies.set(AGE_COOKIE, createAgeToken(secret, Date.now(), AGE_TTL_MS), {
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookies(),
    path: "/",
    maxAge: AGE_TTL_MS / 1000,
  });
  return response;
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin is not allowed.", 403);
  const response = noStore(NextResponse.json({ ok: true }));
  response.cookies.set(AGE_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
