import { NextRequest, NextResponse } from "next/server";
import {
  getSessionFromRequest,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import { readSandboxDb, writeSandboxDb } from "@/lib/server/sandbox-db";
import {
  PROGRESS_STAGE_ORDER,
  type ProgressStage,
} from "@/lib/listing-workflow";

const ALLOWED_STAGES = new Set<ProgressStage>([
  ...PROGRESS_STAGE_ORDER,
  "CANCELLED",
]);

export async function PATCH(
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

  const { id } = await context.params;
  const db = readSandboxDb();
  const index = db.progressRecords.findIndex((item) => item.id === id);
  if (index < 0) {
    return NextResponse.json(
      { error: "Progress record not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const record = db.progressRecords[index];
  const email = session.email.toLowerCase();
  const isParticipant =
    record.buyerEmail.toLowerCase() === email ||
    record.sellerEmail.toLowerCase() === email;
  const isReviewer = isAuthorizedReviewerRole(session.role);

  if (!isParticipant && !isReviewer) {
    return NextResponse.json(
      { error: "You do not have access to update this progress record." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { stage?: unknown; note?: unknown; cancellationReason?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const nextStage = typeof body.stage === "string" ? (body.stage as ProgressStage) : null;
  if (!nextStage || !ALLOWED_STAGES.has(nextStage)) {
    return NextResponse.json(
      { error: "Specify a valid progress stage." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  const cancelReason =
    typeof body.cancellationReason === "string"
      ? body.cancellationReason.trim().slice(0, 400)
      : note;

  if (nextStage === "CANCELLED" && !cancelReason) {
    return NextResponse.json(
      { error: "Provide a brief reason when cancelling progress tracking." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Only authorized reviewers can move a record into PARTNER_BROKER_REVIEW
  if (nextStage === "PARTNER_BROKER_REVIEW" && !isReviewer) {
    return NextResponse.json(
      { error: "Only an assigned demo reviewer can log the reviewer stage." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const now = new Date().toISOString();
  const updated = {
    ...record,
    stage: nextStage,
    cancellationReason: nextStage === "CANCELLED" ? cancelReason : undefined,
    events: [
      ...record.events,
      {
        id: `PEVT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        at: now,
        actorEmail: session.email,
        actorRole: session.role,
        stage: nextStage,
        note:
          note ||
          cancelReason ||
          `Progress updated to ${nextStage.replaceAll("_", " ").toLowerCase()}.`,
      },
    ],
    updatedAt: now,
  };

  db.progressRecords[index] = updated;
  writeSandboxDb(db);

  return NextResponse.json(
    { record: updated },
    { headers: { "Cache-Control": "no-store" } },
  );
}
