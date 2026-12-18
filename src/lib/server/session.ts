/**
 * Server-side password hashing, HMAC-SHA256 signed HttpOnly cookie sessions,
 * and strict server-side role & scope authorization helpers.
 *
 * Never import this file from client components.
 */

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { DemoRole } from "../demo-auth";
import { getServerFeatureFlags } from "./feature-flags";

export const SESSION_COOKIE_NAME = "yutara_sid";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  email: string;
  name: string;
  role: DemoRole;
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const configured = process.env.YUTARA_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  const flags = getServerFeatureFlags();
  if (flags.demoMode) {
    // Non-production deterministic demo secret scoped strictly to isolated DEMO_MODE.
    return "yutara-isolated-demo-sandbox-session-signing-key-v1";
  }
  throw new Error(
    "YUTARA_SESSION_SECRET must be configured with at least 16 characters outside Demo mode.",
  );
}

export function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const candidate = scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function signSessionToken(user: {
  email: string;
  name: string;
  role: DemoRole;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    email: user.email.toLowerCase(),
    name: user.name,
    role: user.role,
    iat: now,
    exp: now + SESSION_MAX_AGE_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const providedSig = token.slice(dot + 1);
  if (!body || !providedSig) return null;

  let expectedSig: string;
  try {
    expectedSig = createHmac("sha256", getSessionSecret())
      .update(body)
      .digest("base64url");
  } catch {
    return null;
  }

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (
      !parsed ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      typeof parsed.role !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: NextRequest): SessionPayload | null {
  const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(cookieVal);
}

export function attachSessionCookie(
  res: NextResponse,
  user: { email: string; name: string; role: DemoRole },
): void {
  const token = signSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "false",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Role scope guards:
 * - USER: buyer/seller managing own listings, inquiries, site-visit requests, progress notes.
 * - Authorized reviewer (AGENCY_ADMIN / AGENCY_OFFICER / AGENCY_PROCESSOR): assigned review queue.
 * - ADMIN: account management, moderation, and suspicious listing reports ONLY;
 *   Admin account management is NOT automatically a qualification to perform real estate review.
 */
export function isAuthorizedReviewerRole(role?: string | null): boolean {
  return (
    role === "AGENCY_ADMIN" ||
    role === "AGENCY_OFFICER" ||
    role === "AGENCY_PROCESSOR"
  );
}

export function canApproveListingPublication(role?: string | null): boolean {
  return role === "AGENCY_ADMIN" || role === "AGENCY_OFFICER";
}

export function isAdminRole(role?: string | null): boolean {
  return role === "ADMIN";
}
