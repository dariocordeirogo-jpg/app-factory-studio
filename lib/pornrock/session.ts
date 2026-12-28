import { createHmac, timingSafeEqual } from "node:crypto";
import type { Account, Role, SessionPayload } from "./types";

interface TokenPayload {
  purpose: "session" | "age-attestation";
  exp: number;
  [key: string]: unknown;
}

function signature(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function encode(payload: TokenPayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${signature(body, secret)}`;
}

function decode(token: string, secret: string, purpose: TokenPayload["purpose"], now: number): TokenPayload | null {
  const [body, supplied, extra] = token.split(".");
  if (!body || !supplied || extra) return null;
  const expected = signature(body, secret);
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(expected);
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (payload.purpose !== purpose || typeof payload.exp !== "number" || payload.exp <= now) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createSessionToken(account: Account, secret: string, now = Date.now(), ttlMs: number): string {
  return encode(
    { purpose: "session", sub: account.email, email: account.email, role: account.role, exp: now + ttlMs },
    secret,
  );
}

export function verifySessionToken(token: string | undefined, secret: string | null, now = Date.now()): SessionPayload | null {
  if (!token || !secret) return null;
  const payload = decode(token, secret, "session", now);
  if (!payload || typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
  if (payload.role !== "admin" && payload.role !== "moderator") return null;
  return { purpose: "session", sub: payload.sub, email: payload.email, role: payload.role, exp: payload.exp };
}

export function createAgeToken(secret: string, now = Date.now(), ttlMs: number): string {
  return encode({ purpose: "age-attestation", exp: now + ttlMs }, secret);
}

export function verifyAgeToken(token: string | undefined, secret: string | null, now = Date.now()): boolean {
  if (!token || !secret) return false;
  return decode(token, secret, "age-attestation", now) !== null;
}

export function hasRole(role: Role, allowed: Role[]): boolean {
  return allowed.includes(role);
}
