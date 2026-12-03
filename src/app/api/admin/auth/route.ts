import { NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  checkCredentials,
  clearFailedLogins,
  createSessionToken,
  getAdminSession,
  isAdminAuthConfigured,
  isRateLimited,
  recordFailedLogin,
} from "@/lib/admin-auth";

// GET    → current admin (or 401)
// POST   → login  { email, password }
// DELETE → logout

function clientIp(req: NextRequest): string {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

function adminPayload(email: string) {
  return {
    uid: email,
    email,
    displayName: process.env.ADMIN_NAME || "Admin",
    role: "super_admin" as const,
  };
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return Response.json({ success: false }, { status: 401 });
  return Response.json({ success: true, admin: adminPayload(session.email) });
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      { success: false, error: "Admin login is not set up. Run scripts/set-admin-password.mjs and add the ADMIN_* variables." },
      { status: 500 }
    );
  }

  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    return Response.json({ success: false, error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }

  let email = "";
  let password = "";
  try {
    const body = await req.json();
    email = String(body.email || "");
    password = String(body.password || "");
  } catch {
    return Response.json({ success: false, error: "Bad request" }, { status: 400 });
  }

  if (!checkCredentials(email, password)) {
    recordFailedLogin(ip);
    return Response.json({ success: false, error: "Invalid email or password" }, { status: 401 });
  }

  clearFailedLogins(ip);
  const normalized = email.trim().toLowerCase();
  const { token, maxAge } = createSessionToken(normalized);
  const res = Response.json({ success: true, admin: adminPayload(normalized) });
  res.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`
  );
  return res;
}

export async function DELETE() {
  const res = Response.json({ success: true });
  res.headers.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
  return res;
}
