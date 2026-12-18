import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";
import { readSandboxDb, sanitizeUserForClient } from "@/lib/server/sandbox-db";
import { attachSessionCookie, verifyPassword } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`login:${ip}`, 25, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await req.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !email.includes("@") || !password) {
    return NextResponse.json(
      { error: "Enter both a valid email address and password." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const flags = getServerFeatureFlags();
  const db = readSandboxDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);

  if (!user) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Seeded demo accounts are strictly disabled if DEMO_MODE is turned off server-side
  if (user.isSeededDemo && !flags.demoMode) {
    return NextResponse.json(
      { error: "Demo accounts are disabled in this environment." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (user.status !== "ACTIVE") {
    return NextResponse.json(
      { error: "This account is currently suspended. Contact an administrator." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const safeUser = sanitizeUserForClient(user);
  const res = NextResponse.json(
    { user: safeUser },
    { headers: { "Cache-Control": "no-store" } },
  );
  attachSessionCookie(res, {
    email: user.email,
    name: user.name,
    role: user.role,
  });
  return res;
}
