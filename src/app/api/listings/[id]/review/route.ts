import { NextRequest, NextResponse } from "next/server";
import {
  canApproveListingPublication,
  getSessionFromRequest,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";
import {
  readSandboxDb,
  toReviewerListing,
  writeSandboxDb,
} from "@/lib/server/sandbox-db";
import {
  evaluatePublicationEligibility,
  REQUIRED_DOCUMENT_SPECS,
  type DocumentReviewStatus,
  type ListingAuditEntry,
  type RequiredDocKey,
} from "@/lib/listing-workflow";

const VALID_DOC_KEYS = new Set<RequiredDocKey>(
  REQUIRED_DOCUMENT_SPECS.map((s) => s.key),
);
const REVIEWER_DOC_STATUSES = new Set<DocumentReviewStatus>([
  "REVIEWED",
  "NEEDS_CORRECTION",
  "REJECTED",
  "NEEDS_REVIEW",
]);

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

  // SECURITY INVARIANT: Buyers/sellers (USER) and non-qualified Admin account managers
  // cannot perform professional document review or approve publication.
  if (!isAuthorizedReviewerRole(session.role)) {
    return NextResponse.json(
      {
        error:
          "Only an assigned authorized reviewer can review documents or approve listings. Admin account management does not grant real estate review authority.",
      },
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

  let body: {
    action?: unknown;
    documentKey?: unknown;
    documentStatus?: unknown;
    note?: unknown;
    reason?: unknown;
    discrepancy?: unknown;
    confirmDestructive?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const action = typeof body.action === "string" ? body.action : "";
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  const flags = getServerFeatureFlags();
  const isDemoDecision = !flags.productionReviewerEnabled;
  const listing = db.listings[index];
  const prevStatus = listing.workflowStatus;
  const now = new Date().toISOString();

  const recordAudit = (
    auditAction: ListingAuditEntry["action"],
    nextStatus: string,
    extra?: { documentKey?: RequiredDocKey; reason?: string },
  ) => {
    db.auditLogs.unshift({
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listingId: listing.id,
      listingVersion: listing.version,
      timestamp: now,
      actorEmail: session.email,
      actorName: session.name,
      actorRole: session.role,
      action: auditAction,
      previousStatus: prevStatus,
      nextStatus,
      documentKey: extra?.documentKey,
      reason: extra?.reason,
      isDemoDecision,
    });
  };

  if (action === "start_review") {
    const next = {
      ...listing,
      workflowStatus: "UNDER_REVIEW" as const,
      assignedReviewerEmail: session.email,
      updatedAt: now,
    };
    db.listings[index] = next;
    recordAudit("DOCUMENT_REVIEWED", "UNDER_REVIEW", {
      reason: reason || "Assigned reviewer opened listing for checklist inspection.",
    });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "review_document") {
    const docKey = typeof body.documentKey === "string" ? (body.documentKey as RequiredDocKey) : null;
    const docStatus =
      typeof body.documentStatus === "string"
        ? (body.documentStatus as DocumentReviewStatus)
        : null;
    if (!docKey || !VALID_DOC_KEYS.has(docKey)) {
      return NextResponse.json(
        { error: "Specify a valid checklist document key." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!docStatus || !REVIEWER_DOC_STATUSES.has(docStatus)) {
      return NextResponse.json(
        { error: "Specify a valid document review decision." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const targetDoc = listing.documents.find((d) => d.key === docKey);
    if (!targetDoc) {
      return NextResponse.json(
        { error: "Checklist record not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (docStatus === "REVIEWED" && (!targetDoc.fileName || targetDoc.status === "NOT_SUBMITTED")) {
      return NextResponse.json(
        {
          error:
            "Cannot mark a missing document as Reviewed before a sample record is submitted.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    if ((docStatus === "NEEDS_CORRECTION" || docStatus === "REJECTED") && !note && !reason) {
      return NextResponse.json(
        { error: "Provide a concise review note explaining what needs correction or why it was rejected." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const nextDocs = listing.documents.map((doc) =>
      doc.key === docKey
        ? {
            ...doc,
            status: docStatus,
            reviewedAt: now,
            reviewedBy: session.email,
            reviewerNote: note || reason || (isDemoDecision ? "Checked in Demo mode." : "Reviewed."),
          }
        : doc,
    );

    const nextWorkflow =
      docStatus === "NEEDS_CORRECTION" || docStatus === "REJECTED"
        ? ("NEEDS_CORRECTION" as const)
        : prevStatus === "PUBLISHED" || prevStatus === "APPROVED_FOR_PUBLICATION"
          ? prevStatus
          : ("UNDER_REVIEW" as const);

    const next = {
      ...listing,
      documents: nextDocs,
      workflowStatus: nextWorkflow,
      listingStatus:
        nextWorkflow === "PUBLISHED" ? ("OPEN_FOR_OFFERS" as const) : ("CLOSED" as const),
      correctionSummary:
        docStatus === "NEEDS_CORRECTION" || docStatus === "REJECTED"
          ? note || reason
          : listing.correctionSummary,
      updatedAt: now,
    };

    db.listings[index] = next;
    recordAudit("DOCUMENT_REVIEWED", nextWorkflow, {
      documentKey: docKey,
      reason: `${docKey} marked ${docStatus}${note || reason ? `: ${note || reason}` : ""}`,
    });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "flag_discrepancy") {
    const flagText =
      typeof body.discrepancy === "string"
        ? body.discrepancy.trim().slice(0, 300)
        : reason;
    if (!flagText) {
      return NextResponse.json(
        { error: "Describe the discrepancy to flag." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const nextFlags = listing.discrepancyFlags.includes(flagText)
      ? listing.discrepancyFlags
      : [...listing.discrepancyFlags, flagText];
    const next = {
      ...listing,
      discrepancyFlags: nextFlags,
      workflowStatus: "NEEDS_CORRECTION" as const,
      listingStatus: "CLOSED" as const,
      correctionSummary: flagText,
      approvedAt: undefined,
      approvedBy: undefined,
      publishedAt: undefined,
      publishedBy: undefined,
      promoted: false,
      updatedAt: now,
    };
    db.listings[index] = next;
    recordAudit("DISCREPANCY_FLAGGED", "NEEDS_CORRECTION", { reason: flagText });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "resolve_discrepancies") {
    const next = {
      ...listing,
      discrepancyFlags: [],
      correctionSummary: undefined,
      workflowStatus:
        prevStatus === "NEEDS_CORRECTION" ? ("UNDER_REVIEW" as const) : prevStatus,
      updatedAt: now,
    };
    db.listings[index] = next;
    recordAudit("DISCREPANCY_RESOLVED", next.workflowStatus, {
      reason: reason || "Flagged discrepancies marked resolved by reviewer.",
    });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "request_correction") {
    if (!reason) {
      return NextResponse.json(
        { error: "Enter a clear correction reason for the seller." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const next = {
      ...listing,
      workflowStatus: "NEEDS_CORRECTION" as const,
      listingStatus: "CLOSED" as const,
      correctionSummary: reason,
      approvedAt: undefined,
      approvedBy: undefined,
      publishedAt: undefined,
      publishedBy: undefined,
      promoted: false,
      updatedAt: now,
    };
    db.listings[index] = next;
    recordAudit("CORRECTION_REQUESTED", "NEEDS_CORRECTION", { reason });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "approve_for_publication") {
    if (!canApproveListingPublication(session.role)) {
      return NextResponse.json(
        { error: "Your reviewer role can inspect records but cannot issue final publication approval." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    const check = evaluatePublicationEligibility(listing);
    if (!check.eligible) {
      return NextResponse.json(
        {
          error: "Publication gate blocked approval: required checks are incomplete.",
          reasons: check.reasons,
          checklist: check.checklist,
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const next = {
      ...listing,
      workflowStatus: "APPROVED_FOR_PUBLICATION" as const,
      listingStatus: "CLOSED" as const,
      approvedAt: now,
      approvedBy: session.email,
      correctionSummary: undefined,
      suspensionReason: undefined,
      updatedAt: now,
    };
    db.listings[index] = next;
    recordAudit("APPROVED_FOR_PUBLICATION", "APPROVED_FOR_PUBLICATION", {
      reason:
        reason ||
        (isDemoDecision
          ? "Demo document review passed all 4 required sample checks."
          : "All required records reviewed by authorized partner broker."),
    });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "publish") {
    if (!canApproveListingPublication(session.role)) {
      return NextResponse.json(
        { error: "Your reviewer role cannot publish listings." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    const check = evaluatePublicationEligibility(listing);
    if (!check.eligible) {
      return NextResponse.json(
        {
          error: "Cannot publish listing until all required document checks pass.",
          reasons: check.reasons,
          checklist: check.checklist,
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (listing.workflowStatus !== "APPROVED_FOR_PUBLICATION") {
      return NextResponse.json(
        {
          error:
            "Listing must first be explicitly Approved for Publication before publishing.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const next = {
      ...listing,
      workflowStatus: "PUBLISHED" as const,
      listingStatus: "OPEN_FOR_OFFERS" as const,
      publishedAt: now,
      publishedBy: session.email,
      documentReviewLabel: isDemoDecision
        ? "Demo document review"
        : "Documents reviewed by partner broker",
      updatedAt: now,
    };
    db.listings[index] = next;
    recordAudit("PUBLISHED", "PUBLISHED", {
      reason: reason || "Published after completing all required review checks.",
    });
    writeSandboxDb(db);
    return NextResponse.json(
      { listing: toReviewerListing(next), isDemoDecision },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "suspend" || action === "reject" || action === "archive") {
    if (!body.confirmDestructive) {
      return NextResponse.json(
        { error: "Explicit confirmation is required for suspend, reject, or archive actions." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!reason || reason.length < 5) {
      return NextResponse.json(
        { error: "Provide a clear reason (at least 5 characters) for this action." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const targetWorkflow =
      action === "suspend"
        ? ("SUSPENDED" as const)
        : action === "reject"
          ? ("REJECTED" as const)
          : ("ARCHIVED" as const);
    const next = {
      ...listing,
      workflowStatus: targetWorkflow,
      listingStatus:
        targetWorkflow === "ARCHIVED"
          ? ("CLOSED" as const)
          : ("TERMINATED" as const),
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
    db.listings[index] = next;
    recordAudit(
      action === "suspend" ? "SUSPENDED" : action === "reject" ? "REJECTED" : "ARCHIVED",
      targetWorkflow,
      { reason },
    );
    writeSandboxDb(db);
    return NextResponse.json(
      {
        listing: toReviewerListing(next),
        isDemoDecision,
        message: "Listing unpublished immediately and removed from all public views.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { error: "Unsupported review action." },
    { status: 400, headers: { "Cache-Control": "no-store" } },
  );
}
