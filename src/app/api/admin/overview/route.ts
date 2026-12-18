import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, isAdminRole } from "@/lib/server/session";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";
import {
  readSandboxDb,
  sanitizeUserForClient,
  toAdminModerationListing,
} from "@/lib/server/sandbox-db";

export async function GET(req: NextRequest) {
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

  const db = readSandboxDb();
  const flags = getServerFeatureFlags();

  const publishedCount = db.listings.filter(
    (l) => l.workflowStatus === "PUBLISHED",
  ).length;
  const reviewQueueCount = db.listings.filter((l) =>
    ["SUBMITTED", "PENDING_REVIEW", "UNDER_REVIEW", "NEEDS_CORRECTION"].includes(
      l.workflowStatus,
    ),
  ).length;
  const openReportsCount = db.reports.filter(
    (r) => r.status === "OPEN" || r.status === "ESCALATED",
  ).length;

  return NextResponse.json(
    {
      counts: {
        totalListings: db.listings.length,
        publishedListings: publishedCount,
        pendingReviewListings: reviewQueueCount,
        totalUsers: db.users.length,
        openReports: openReportsCount,
        inquiries: db.inquiries.length,
        pricingFeedback: db.pricingInterest.length,
      },
      flags,
      listings: db.listings.map(toAdminModerationListing),
      users: db.users.map(sanitizeUserForClient),
      reports: db.reports,
      recentAudit: db.auditLogs.slice(0, 30),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
