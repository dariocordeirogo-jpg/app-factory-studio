import { NextResponse } from "next/server";
import { denylistEnabled, isDeniedUrl } from "@/lib/pornrock/denylist";
import { jsonError, noStore, sameOrigin } from "@/lib/pornrock/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin is not allowed.", 403);
  let body: { url?: unknown };
  try {
    body = await request.json() as { url?: unknown };
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  if (typeof body.url !== "string" || body.url.length > 2000) return jsonError("A valid URL of at most 2000 characters is required.", 400);
  let parsed: URL;
  try {
    parsed = new URL(body.url);
  } catch {
    return jsonError("Invalid URL.", 400);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return jsonError("Only HTTP and HTTPS URLs can be checked.", 400);
  if (parsed.username || parsed.password) return jsonError("URLs containing credentials are not accepted.", 400);
  const denied = isDeniedUrl(parsed.toString());
  return noStore(NextResponse.json({ allowed: !denied, denied, denylistEnabled: denylistEnabled(), visited: false }));
}
