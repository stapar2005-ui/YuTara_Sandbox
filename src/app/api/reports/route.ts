import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import {
  getSessionFromRequest,
  isAdminRole,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import {
  readSandboxDb,
  writeSandboxDb,
  type ListingReportRecord,
} from "@/lib/server/sandbox-db";

const VALID_CATEGORIES = new Set<ListingReportRecord["category"]>([
  "SUSPECTED_FRAUD",
  "OWNERSHIP_DISPUTE",
  "INACCURATE_DETAILS",
  "DUPLICATE_LISTING",
  "OTHER",
]);

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!isAdminRole(session.role) && !isAuthorizedReviewerRole(session.role)) {
    return NextResponse.json(
      { error: "Reports queue is restricted to administrators and assigned reviewers." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  const db = readSandboxDb();
  return NextResponse.json(
    { reports: db.reports },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`report:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reports submitted. Please try again shortly." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { propertyId?: unknown; category?: unknown; details?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const propertyId = Number(body.propertyId);
  const category =
    typeof body.category === "string"
      ? (body.category as ListingReportRecord["category"])
      : "OTHER";
  const details = typeof body.details === "string" ? body.details.trim() : "";

  if (!Number.isInteger(propertyId) || propertyId <= 0) {
    return NextResponse.json(
      { error: "Specify a valid listing ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: "Select a valid report category." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (details.length < 10 || details.length > 1000) {
    return NextResponse.json(
      { error: "Describe the concern clearly (10–1,000 characters)." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const listing = db.listings.find((l) => l.id === propertyId);
  if (!listing) {
    return NextResponse.json(
      { error: "Listing not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const session = getSessionFromRequest(req);
  const now = new Date().toISOString();
  const report: ListingReportRecord = {
    id: `RPT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    propertyId: listing.id,
    propertyTitle: listing.title,
    category,
    details,
    reporterEmail: session?.email || "anonymous-sandbox-visitor",
    status: "OPEN",
    createdAt: now,
    updatedAt: now,
  };

  db.reports.unshift(report);
  writeSandboxDb(db);

  return NextResponse.json(
    {
      id: report.id,
      status: report.status,
      message:
        "Report logged for manual moderation and qualified review escalation.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
