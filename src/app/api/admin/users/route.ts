import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, hashPassword, isAdminRole } from "@/lib/server/session";
import {
  readSandboxDb,
  sanitizeUserForClient,
  writeSandboxDb,
  type ServerUserRecord,
} from "@/lib/server/sandbox-db";
import type { DemoRole } from "@/lib/demo-auth";

const ALLOWED_ROLES = new Set<DemoRole>([
  "USER",
  "ADMIN",
  "AGENCY_ADMIN",
  "AGENCY_OFFICER",
  "AGENCY_PROCESSOR",
  "AGENCY_VIEWER",
]);

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "Administrator role required." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { name?: unknown; email?: unknown; password?: unknown; role?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = (typeof body.role === "string" ? body.role : "USER") as DemoRole;

  if (name.length < 2 || !email.includes("@") || password.length < 8) {
    return NextResponse.json(
      { error: "Provide name, valid email, and a password of at least 8 characters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!ALLOWED_ROLES.has(role)) {
    return NextResponse.json(
      { error: "Invalid account role." },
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

  const now = new Date().toISOString();
  const created: ServerUserRecord = {
    id: `USR-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    email,
    name,
    role,
    passwordHash: hashPassword(password),
    status: "ACTIVE",
    isSeededDemo: false,
    createdAt: now,
    updatedAt: now,
  };

  db.users.unshift(created);
  writeSandboxDb(db);

  return NextResponse.json(
    { user: sanitizeUserForClient(created) },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "Administrator role required." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { userId?: unknown; status?: unknown; role?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const userId = typeof body.userId === "string" ? body.userId : "";
  const db = readSandboxDb();
  const index = db.users.findIndex((u) => u.id === userId);
  if (index < 0) {
    return NextResponse.json(
      { error: "User not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const target = db.users[index];
  if (
    target.email.toLowerCase() === session.email.toLowerCase() &&
    body.status === "SUSPENDED"
  ) {
    return NextResponse.json(
      { error: "You cannot suspend your own active administrator account." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const nextStatus =
    body.status === "ACTIVE" || body.status === "SUSPENDED"
      ? body.status
      : target.status;
  const nextRole =
    typeof body.role === "string" && ALLOWED_ROLES.has(body.role as DemoRole)
      ? (body.role as DemoRole)
      : target.role;

  db.users[index] = {
    ...target,
    status: nextStatus,
    role: nextRole,
    updatedAt: new Date().toISOString(),
  };
  writeSandboxDb(db);

  return NextResponse.json(
    { user: sanitizeUserForClient(db.users[index]) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
