import { NextRequest, NextResponse } from "next/server";
import {
  getSessionFromRequest,
  isAdminRole,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import { readSandboxDb } from "@/lib/server/sandbox-db";

export async function GET(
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
  if (!isAuthorizedReviewerRole(session.role) && !isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "Audit history is restricted to authorized reviewers and administrators." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id } = await context.params;
  const numericId = Number(id);
  const db = readSandboxDb();
  const entries = db.auditLogs.filter((entry) => entry.listingId === numericId);

  return NextResponse.json(
    { auditLogs: entries },
    { headers: { "Cache-Control": "no-store" } },
  );
}
