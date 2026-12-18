import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";
import {
  readSandboxDb,
  sanitizeUserForClient,
  writeSandboxDb,
  type ServerUserRecord,
} from "@/lib/server/sandbox-db";
import { attachSessionCookie, hashPassword } from "@/lib/server/session";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PSN_RE = /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const flags = getServerFeatureFlags();

  // Reject any attempt to submit real ID or biometric data while those gates are off
  if (
    (!flags.realIdCaptureEnabled && (body.nationalIdNumber || body.idDocumentData || body.id1Url)) ||
    (!flags.biometricCaptureEnabled && (body.faceScanUrl || body.biometricData))
  ) {
    return NextResponse.json(
      {
        error:
          "Government ID and biometric capture are disabled in Demo mode. Create a standard account without uploading sensitive personal IDs.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const mobile = typeof body.mobile === "string" ? body.mobile.trim() : "";
  const consent = Boolean(body.consent);

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: "Enter your full name (2–80 characters)." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!EMAIL_RE.test(email) || email.length > 120) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (PSN_RE.test(name) || PSN_RE.test(email) || PSN_RE.test(mobile)) {
    return NextResponse.json(
      {
        error:
          "Do not enter National ID / PhilSys numbers in registration fields.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be between 8 and 128 characters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!consent) {
    return NextResponse.json(
      { error: "Please acknowledge the Privacy Notice and Terms before creating an account." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }

  // SECURITY INVARIANT: Self-registration ALWAYS assigns the standard USER role.
  // Any client-supplied role (e.g. ADMIN, AGENCY_ADMIN, AGENCY_OFFICER) is strictly ignored.
  const now = new Date().toISOString();
  const created: ServerUserRecord = {
    id: `USR-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    email,
    name,
    role: "USER",
    mobile: mobile ? mobile.slice(0, 24) : undefined,
    passwordHash: hashPassword(password),
    status: "ACTIVE",
    isSeededDemo: false,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(created);
  writeSandboxDb(db);

  const safeUser = sanitizeUserForClient(created);
  const res = NextResponse.json(
    {
      user: safeUser,
      notice:
        "Demo account created with standard buyer/seller access. Elevated admin or reviewer roles cannot be granted through self-registration.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
  attachSessionCookie(res, {
    email: created.email,
    name: created.name,
    role: "USER",
  });
  return res;
}
