import { NextRequest, NextResponse } from "next/server";
import {
  getSessionFromRequest,
  isAdminRole,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import { readSandboxDb, writeSandboxDb } from "@/lib/server/sandbox-db";

const VALID_STATUSES = new Set(["OPEN", "ESCALATED", "RESOLVED", "DISMISSED"]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = getSessionFromRequest(req);
  if (!session || (!isAdminRole(session.role) && !isAuthorizedReviewerRole(session.role))) {
    return NextResponse.json(
      { error: "Administrator or assigned reviewer role required." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id } = await context.params;
  const db = readSandboxDb();
  const index = db.reports.findIndex((r) => r.id === id);
  if (index < 0) {
    return NextResponse.json(
      { error: "Report not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { status?: unknown; escalationNote?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const status = typeof body.status === "string" ? body.status : "";
  if (!VALID_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Invalid report status." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  db.reports[index] = {
    ...db.reports[index],
    status: status as (typeof db.reports)[number]["status"],
    escalationNote:
      typeof body.escalationNote === "string"
        ? body.escalationNote.trim().slice(0, 400)
        : db.reports[index].escalationNote,
    handledBy: session.email,
    updatedAt: new Date().toISOString(),
  };
  writeSandboxDb(db);

  return NextResponse.json(
    { report: db.reports[index] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
