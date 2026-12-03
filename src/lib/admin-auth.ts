// Server-only: admin login without Firebase Authentication.
//
// Credentials live in environment variables (.env locally, Vercel in production):
//   ADMIN_EMAIL           admin login email
//   ADMIN_PASSWORD_HASH   scrypt hash made by scripts/set-admin-password.mjs
//   ADMIN_SESSION_SECRET  long random string used to sign the session cookie
//
// A successful login sets an httpOnly, HMAC-signed cookie valid for 7 days.

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "admin_session";
const SESSION_DAYS = 7;

export interface AdminSession {
  email: string;
  exp: number; // ms since epoch
}

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET || "";
  if (s.length < 32) throw new Error("ADMIN_SESSION_SECRET is missing or shorter than 32 characters");
  return s;
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD_HASH &&
      (process.env.ADMIN_SESSION_SECRET || "").length >= 32
  );
}

// ─── Password hashing (format: scrypt:N:saltHex:hashHex — no "$", safe in .env) ───

export function hashPassword(password: string, N = 16384): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N, r: 8, p: 1 });
  return `scrypt:${N}:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [algo, nStr, saltHex, hashHex] = (stored || "").split(":");
  if (algo !== "scrypt" || !nStr || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length, {
    N: Number(nStr),
    r: 8,
    p: 1,
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Constant-time check of email + password against the env credentials. */
export function checkCredentials(email: string, password: string): boolean {
  const wantEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const gotEmail = (email || "").trim().toLowerCase();
  const a = Buffer.from(createHmac("sha256", "e").update(wantEmail).digest());
  const b = Buffer.from(createHmac("sha256", "e").update(gotEmail).digest());
  const emailOk = wantEmail.length > 0 && timingSafeEqual(a, b);
  // Always run scrypt so a wrong email takes as long as a wrong password.
  const passOk = verifyPassword(password || "", process.env.ADMIN_PASSWORD_HASH || "");
  return emailOk && passOk;
}

// ─── Session token: base64url(json).base64url(hmac) ───

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function createSessionToken(email: string): { token: string; maxAge: number } {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const payload: AdminSession = { email, exp: Date.now() + maxAge * 1000 };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return { token: `${data}.${sign(data)}`, maxAge };
}

export function verifySessionToken(token: string | undefined): AdminSession | null {
  if (!token || !isAdminAuthConfigured()) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const session = JSON.parse(Buffer.from(data, "base64url").toString()) as AdminSession;
    if (!session.exp || session.exp < Date.now()) return null;
    // Changing ADMIN_EMAIL logs out old sessions.
    if (session.email !== (process.env.ADMIN_EMAIL || "").trim().toLowerCase()) return null;
    return session;
  } catch {
    return null;
  }
}

/** Use in route handlers: returns the session, or null if not logged in. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

// ─── Simple login rate limit (per server instance) ───

const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

export function isRateLimited(ip: string): boolean {
  const a = attempts.get(ip);
  return !!a && a.count >= MAX_ATTEMPTS && a.until > Date.now();
}

export function recordFailedLogin(ip: string) {
  const a = attempts.get(ip);
  if (!a || a.until < Date.now()) attempts.set(ip, { count: 1, until: Date.now() + LOCK_MS });
  else a.count++;
}

export function clearFailedLogins(ip: string) {
  attempts.delete(ip);
}
