import { NextRequest, NextResponse } from "next/server";
import {
  getSessionFromRequest,
  isAdminRole,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import {
  readSandboxDb,
  toAdminModerationListing,
  toOwnerListing,
  toPublicListing,
  toReviewerListing,
  writeSandboxDb,
} from "@/lib/server/sandbox-db";
import {
  canFeatureListing,
  hasMaterialListingChange,
  isListingPubliclyVisible,
  shouldInvalidateApproval,
  type ListingAuditEntry,
  type OwnershipCapacity,
} from "@/lib/listing-workflow";
import {
  buildParcelFootprint,
  formatBarangayAddress,
  getBarangayLocation,
  isOfficialPanaboBarangay,
} from "@/lib/yutara-config";
import type { RoadAccess } from "@/lib/marketplace";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json(
      { error: "Listing not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const listing = db.listings.find((item) => item.id === numericId);
  if (!listing) {
    return NextResponse.json(
      { error: "Listing not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const session = getSessionFromRequest(req);
  const isOwner =
    Boolean(session) &&
    listing.sellerEmail.toLowerCase() === session!.email.toLowerCase();
  const isReviewer = Boolean(session) && isAuthorizedReviewerRole(session!.role);
  const isAdmin = Boolean(session) && isAdminRole(session!.role);

  // SECURITY INVARIANT: Direct ID/URL request for any non-published listing
  // returns 404 for anonymous visitors or other non-owner users so private drafts never leak.
  if (!isListingPubliclyVisible(listing)) {
    if (isReviewer) {
      return NextResponse.json(
        { listing: toReviewerListing(listing), accessScope: "reviewer" },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (isOwner) {
      return NextResponse.json(
        { listing: toOwnerListing(listing), accessScope: "owner" },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (isAdmin) {
      return NextResponse.json(
        { listing: toAdminModerationListing(listing), accessScope: "admin" },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { error: "Listing not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Published listing
  if (isReviewer) {
    return NextResponse.json(
      { listing: toReviewerListing(listing), accessScope: "reviewer" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  if (isOwner) {
    return NextResponse.json(
      { listing: toOwnerListing(listing), accessScope: "owner" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { listing: toPublicListing(listing), accessScope: "public" },
    { headers: { "Cache-Control": "no-store" } },
  );
}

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
  const numericId = Number(id);
  const db = readSandboxDb();
  const index = db.listings.findIndex((item) => item.id === numericId);
  if (index < 0) {
    return NextResponse.json(
      { error: "Listing not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const existing = db.listings[index];
  // SECURITY INVARIANT: Only the listing owner can edit their own listing via PATCH.
  if (existing.sellerEmail.toLowerCase() !== session.email.toLowerCase()) {
    return NextResponse.json(
      { error: "You do not have permission to edit another owner's listing." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  // SECURITY INVARIANT: Sellers cannot self-approve, publish, or tamper with reviewer fields.
  if (
    body.workflowStatus === "PUBLISHED" ||
    body.workflowStatus === "APPROVED_FOR_PUBLICATION" ||
    body.documents !== undefined ||
    body.approvedBy !== undefined ||
    body.publishedBy !== undefined
  ) {
    return NextResponse.json(
      {
        error:
          "Sellers cannot self-approve listings or directly overwrite reviewer document statuses.",
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Optional featured toggle (eligible published listings only, never overrides review)
  if (body.promoted !== undefined) {
    const wantFeatured = Boolean(body.promoted);
    if (wantFeatured && !canFeatureListing(existing)) {
      return NextResponse.json(
        {
          error:
            "Featured placement is available only for eligible published listings and never overrides document review.",
        },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  const patch: Partial<typeof existing> = {};
  if (typeof body.title === "string") {
    const t = body.title.trim();
    if (t.length < 6 || t.length > 120) {
      return NextResponse.json(
        { error: "Listing title must be between 6 and 120 characters." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    patch.title = t;
  }
  if (typeof body.propertyType === "string") {
    patch.propertyType = body.propertyType.trim();
    patch.type = patch.propertyType;
  }
  if (typeof body.barangay === "string") {
    const b = body.barangay.trim();
    if (!isOfficialPanaboBarangay(b)) {
      return NextResponse.json(
        { error: "Select an official Panabo City barangay." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    const loc = getBarangayLocation(b);
    patch.barangay = b;
    patch.generalAddress = formatBarangayAddress(b);
    patch.latitude = loc.lat;
    patch.longitude = loc.lng;
  }
  if (body.price !== undefined) {
    const p = Number(body.price);
    if (!Number.isFinite(p) || p <= 0) {
      return NextResponse.json(
        { error: "Seller asking price must be greater than 0." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    patch.price = p;
  }
  if (body.area !== undefined) {
    const a = Number(body.area);
    if (!Number.isFinite(a) || a <= 0) {
      return NextResponse.json(
        { error: "Lot area must be greater than 0 sqm." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    patch.area = a;
  }
  if (typeof body.roadAccess === "string") {
    patch.roadAccess = body.roadAccess as RoadAccess;
  }
  if (typeof body.utilities === "string") {
    patch.utilities = body.utilities.trim().slice(0, 200);
  }
  if (typeof body.description === "string") {
    const d = body.description.trim();
    if (d.length < 15 || d.length > 2000) {
      return NextResponse.json(
        { error: "Description must be between 15 and 2,000 characters." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    patch.description = d;
  }
  if (typeof body.ownershipCapacity === "string") {
    patch.ownershipCapacity = body.ownershipCapacity as OwnershipCapacity;
  }
  if (typeof body.authorityReference === "string") {
    patch.authorityReference = body.authorityReference.trim().slice(0, 120);
  }
  if (body.ownershipDeclared !== undefined) {
    patch.ownershipDeclared = Boolean(body.ownershipDeclared);
  }

  const now = new Date().toISOString();
  const materialEdit = hasMaterialListingChange(existing, patch);
  const invalidated = materialEdit && shouldInvalidateApproval(existing.workflowStatus);

  const nextStatus = invalidated
    ? "PENDING_REVIEW"
    : body.resubmitForReview === true &&
        (existing.workflowStatus === "DRAFT" ||
          existing.workflowStatus === "NEEDS_CORRECTION")
      ? "PENDING_REVIEW"
      : existing.workflowStatus;

  const updated = {
    ...existing,
    ...patch,
    version: materialEdit ? existing.version + 1 : existing.version,
    parcelBoundary: buildParcelFootprint(
      patch.latitude ?? existing.latitude,
      patch.longitude ?? existing.longitude,
      patch.area ?? existing.area,
    ),
    workflowStatus: nextStatus,
    listingStatus:
      nextStatus === "PUBLISHED" ? ("OPEN_FOR_OFFERS" as const) : ("CLOSED" as const),
    approvedAt: invalidated ? undefined : existing.approvedAt,
    approvedBy: invalidated ? undefined : existing.approvedBy,
    publishedAt: invalidated ? undefined : existing.publishedAt,
    publishedBy: invalidated ? undefined : existing.publishedBy,
    promoted: invalidated
      ? false
      : body.promoted !== undefined
        ? Boolean(body.promoted)
        : existing.promoted,
    updatedAt: now,
  };

  db.listings[index] = updated;

  if (invalidated) {
    const audit: ListingAuditEntry = {
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listingId: updated.id,
      listingVersion: updated.version,
      timestamp: now,
      actorEmail: session.email,
      actorName: session.name,
      actorRole: session.role,
      action: "MATERIAL_EDIT_REQUIRES_REREVIEW",
      previousStatus: existing.workflowStatus,
      nextStatus: "PENDING_REVIEW",
      reason:
        "Material listing facts were edited after approval; stale approval invalidated and listing returned to Pending Review.",
      isDemoDecision: true,
    };
    db.auditLogs.unshift(audit);
  } else if (body.resubmitForReview === true && nextStatus === "PENDING_REVIEW") {
    const audit: ListingAuditEntry = {
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listingId: updated.id,
      listingVersion: updated.version,
      timestamp: now,
      actorEmail: session.email,
      actorName: session.name,
      actorRole: session.role,
      action: "SUBMITTED",
      previousStatus: existing.workflowStatus,
      nextStatus: "PENDING_REVIEW",
      reason: "Seller resubmitted updated listing for document review.",
      isDemoDecision: true,
    };
    db.auditLogs.unshift(audit);
  }

  writeSandboxDb(db);

  return NextResponse.json(
    {
      listing: toOwnerListing(updated),
      reReviewTriggered: invalidated,
      message: invalidated
        ? "Material changes saved. Previous approval was invalidated and the listing is now private pending re-review."
        : "Listing updated.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
