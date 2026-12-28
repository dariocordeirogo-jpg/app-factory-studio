import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/pornrock/config";
import { jsonError, noStore, sameOrigin } from "@/lib/pornrock/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin is not allowed.", 403);
  const response = noStore(NextResponse.json({ ok: true }));
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
