import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/server/session";
import {
  readSandboxDb,
  toOwnerListing,
  writeSandboxDb,
} from "@/lib/server/sandbox-db";
import {
  REQUIRED_DOCUMENT_SPECS,
  shouldInvalidateApproval,
  validateDocumentUploadInput,
  type ListingAuditEntry,
  type RequiredDocKey,
} from "@/lib/listing-workflow";

const VALID_DOC_KEYS = new Set<RequiredDocKey>(
  REQUIRED_DOCUMENT_SPECS.map((s) => s.key),
);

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

  const listing = db.listings[index];
  if (listing.sellerEmail.toLowerCase() !== session.email.toLowerCase()) {
    return NextResponse.json(
      { error: "You can only upload documents for your own listings." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: {
    documentKey?: unknown;
    fileName?: unknown;
    mimeType?: unknown;
    fileSizeBytes?: unknown;
    note?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const documentKey = typeof body.documentKey === "string" ? (body.documentKey as RequiredDocKey) : null;
  if (!documentKey || !VALID_DOC_KEYS.has(documentKey)) {
    return NextResponse.json(
      { error: "Select a valid required checklist document type." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const check = validateDocumentUploadInput({
    fileName: typeof body.fileName === "string" ? body.fileName : "",
    mimeType: typeof body.mimeType === "string" ? body.mimeType : "application/pdf",
    fileSizeBytes: typeof body.fileSizeBytes === "number" ? body.fileSizeBytes : 64_000,
    note: typeof body.note === "string" ? body.note : undefined,
  });

  if (!check.valid) {
    return NextResponse.json(
      { error: check.error },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const now = new Date().toISOString();
  const prevStatus = listing.workflowStatus;
  const invalidated = shouldInvalidateApproval(prevStatus);

  // SECURITY INVARIANT: Uploading a document NEVER marks it REVIEWED or approves the listing.
  const nextDocs = listing.documents.map((doc) => {
    if (doc.key !== documentKey) return doc;
    return {
      ...doc,
      status: "SUBMITTED" as const,
      fileName: check.sanitizedFileName,
      mimeType: typeof body.mimeType === "string" ? body.mimeType : "application/pdf",
      fileSizeBytes: typeof body.fileSizeBytes === "number" ? body.fileSizeBytes : 64_000,
      isDemoPlaceholder: true,
      version: (doc.version || 0) + 1,
      uploadedAt: now,
      uploadedBy: session.email,
      reviewedAt: undefined,
      reviewedBy: undefined,
      reviewerNote: undefined,
    };
  });

  const nextWorkflowStatus = invalidated
    ? ("PENDING_REVIEW" as const)
    : prevStatus === "NEEDS_CORRECTION" || prevStatus === "DRAFT"
      ? ("PENDING_REVIEW" as const)
      : prevStatus;

  const updated = {
    ...listing,
    version: listing.version + 1,
    documents: nextDocs,
    workflowStatus: nextWorkflowStatus,
    listingStatus:
      nextWorkflowStatus === "PUBLISHED" ? ("OPEN_FOR_OFFERS" as const) : ("CLOSED" as const),
    approvedAt: invalidated ? undefined : listing.approvedAt,
    approvedBy: invalidated ? undefined : listing.approvedBy,
    publishedAt: invalidated ? undefined : listing.publishedAt,
    publishedBy: invalidated ? undefined : listing.publishedBy,
    promoted: invalidated ? false : listing.promoted,
    updatedAt: now,
  };

  db.listings[index] = updated;

  const audit: ListingAuditEntry = {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    listingId: updated.id,
    listingVersion: updated.version,
    timestamp: now,
    actorEmail: session.email,
    actorName: session.name,
    actorRole: session.role,
    action: invalidated ? "MATERIAL_EDIT_REQUIRES_REREVIEW" : "DOCUMENT_UPLOADED",
    documentKey,
    previousStatus: prevStatus,
    nextStatus: nextWorkflowStatus,
    reason: invalidated
      ? `Replacement document uploaded (${documentKey}); stale approval invalidated pending re-review.`
      : `Sample placeholder uploaded for ${documentKey}; awaiting authorized reviewer check.`,
    isDemoDecision: true,
  };
  db.auditLogs.unshift(audit);
  writeSandboxDb(db);

  return NextResponse.json(
    {
      listing: toOwnerListing(updated),
      reReviewTriggered: invalidated,
      message:
        "Sample document uploaded for review. Uploading alone does not approve or publish a listing.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
