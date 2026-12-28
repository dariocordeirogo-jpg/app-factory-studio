import { NextResponse } from "next/server";
import { authenticate } from "@/lib/pornrock/auth";
import { SESSION_COOKIE, SESSION_TTL_MS, secureCookies, sessionSecret } from "@/lib/pornrock/config";
import { jsonError, noStore, sameOrigin } from "@/lib/pornrock/http";
import { createSessionToken } from "@/lib/pornrock/session";
import { audit, updateDatabase } from "@/lib/pornrock/store";

const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin is not allowed.", 403);
  const secret = sessionSecret();
  if (!secret) return jsonError("PornRock authentication is not configured.", 503);
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json() as { email?: unknown; password?: unknown };
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 500) : "";
  const key = `${request.headers.get("x-forwarded-for") || "local"}:${email}`;
  const now = Date.now();
  const current = attempts.get(key);
  if (current && current.resetAt > now && current.count >= 5) return jsonError("Too many login attempts. Try again later.", 429);
  const account = authenticate(email, password);
  if (!account) {
    attempts.set(key, { count: (current?.resetAt && current.resetAt > now ? current.count : 0) + 1, resetAt: now + 15 * 60 * 1000 });
    return jsonError("Invalid email or password.", 401);
  }
  attempts.delete(key);
  const token = createSessionToken(account, secret, now, SESSION_TTL_MS);
  await updateDatabase((database) => audit(database, account.email, "auth.login", "Administrator session created."));
  const response = noStore(NextResponse.json({ ok: true, role: account.role }));
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookies(),
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}
