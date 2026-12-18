import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, isAdminRole } from "@/lib/server/session";
import {
  readSandboxDb,
  toAdminModerationListing,
  writeSandboxDb,
} from "@/lib/server/sandbox-db";

/**
 * Admin moderation endpoint:
 * Admins can suspend or archive listings for safety/moderation with a mandatory reason.
 * Admins CANNOT bypass document review or publish unreviewed listings.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "Administrator role required." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id } = await context.params;
  const numericId = Number(id);
  const db = readSandboxDb();
  const index = db.listings.findIndex((item) => item.id === numericId);
  if (index < 0) {
    return NextResponse.json(
      { error: "Listing not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { action?: unknown; reason?: unknown; confirmDestructive?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const action = typeof body.action === "string" ? body.action : "";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 400) : "";

  if (action !== "suspend" && action !== "archive") {
    return NextResponse.json(
      {
        error:
          "Admin moderation supports suspend or archive actions only. Publication approval requires an assigned qualified reviewer.",
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!body.confirmDestructive || reason.length < 5) {
    return NextResponse.json(
      { error: "Confirmation and a reason (at least 5 characters) are required." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const listing = db.listings[index];
  const prevStatus = listing.workflowStatus;
  const targetStatus = action === "suspend" ? ("SUSPENDED" as const) : ("ARCHIVED" as const);
  const now = new Date().toISOString();

  const updated = {
    ...listing,
    workflowStatus: targetStatus,
    listingStatus: targetStatus === "ARCHIVED" ? ("CLOSED" as const) : ("TERMINATED" as const),
    suspensionReason: reason,
    terminationReason: reason,
    terminatedBy: session.email,
    terminatedAt: now,
    approvedAt: undefined,
    approvedBy: undefined,
    publishedAt: undefined,
    publishedBy: undefined,
    promoted: false,
    updatedAt: now,
  };

  db.listings[index] = updated;
  db.auditLogs.unshift({
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    listingId: updated.id,
    listingVersion: updated.version,
    timestamp: now,
    actorEmail: session.email,
    actorName: session.name,
    actorRole: session.role,
    action: action === "suspend" ? "SUSPENDED" : "ARCHIVED",
    previousStatus: prevStatus,
    nextStatus: targetStatus,
    reason,
    isDemoDecision: true,
  });
  writeSandboxDb(db);

  return NextResponse.json(
    { listing: toAdminModerationListing(updated) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
