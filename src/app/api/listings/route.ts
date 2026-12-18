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
  type ServerListingRecord,
} from "@/lib/server/sandbox-db";
import {
  createEmptyDocumentChecklist,
  validateDocumentUploadInput,
  type ListingAuditEntry,
  type ListingWorkflowStatus,
  type OwnershipCapacity,
  type RequiredDocKey,
} from "@/lib/listing-workflow";
import {
  buildParcelFootprint,
  formatBarangayAddress,
  getBarangayLocation,
  isOfficialPanaboBarangay,
  YUTARA_SERVICE_AREA,
} from "@/lib/yutara-config";
import type { RoadAccess } from "@/lib/marketplace";

const VALID_CATEGORIES = new Set(["Residential", "Agricultural", "Commercial", "Industrial", "Other"]);
const VALID_ROAD_ACCESS = new Set<RoadAccess>([
  "BARANGAY_ROAD",
  "NATIONAL_ROAD",
  "PRIVATE_ROAD",
  "NONE_SPECIFIED",
]);
const VALID_CAPACITIES = new Set<OwnershipCapacity>([
  "REGISTERED_OWNER",
  "AUTHORIZED_REPRESENTATIVE",
  "CO_OWNER_WITH_CONSENT",
  "ESTATE_REPRESENTATIVE",
]);
const DEFAULT_SAMPLE_IMAGE =
  "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80";

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get("scope") || "public";
  const session = getSessionFromRequest(req);
  const db = readSandboxDb();

  if (scope === "public") {
    const published = db.listings
      .map(toPublicListing)
      .filter((item): item is NonNullable<typeof item> => item !== null);
    return NextResponse.json(
      { listings: published, count: published.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (scope === "mine") {
    const mine = db.listings
      .filter((l) => l.sellerEmail.toLowerCase() === session.email.toLowerCase())
      .map(toOwnerListing);
    return NextResponse.json(
      { listings: mine, count: mine.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (scope === "review") {
    if (!isAuthorizedReviewerRole(session.role)) {
      return NextResponse.json(
        { error: "Authorized reviewer role required to access the document review queue." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    const queue = db.listings.map(toReviewerListing);
    return NextResponse.json(
      { listings: queue, count: queue.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (scope === "admin") {
    if (!isAdminRole(session.role)) {
      return NextResponse.json(
        { error: "Administrator role required." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    const all = db.listings.map(toAdminModerationListing);
    return NextResponse.json(
      { listings: all, count: all.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { error: "Unsupported listing scope." },
    { status: 400, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to submit a land listing." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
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

  // SECURITY INVARIANT: Sellers may NEVER self-approve or directly publish a listing.
  const requestedStatus = typeof body.workflowStatus === "string" ? body.workflowStatus : "";
  if (
    requestedStatus === "PUBLISHED" ||
    requestedStatus === "APPROVED_FOR_PUBLICATION"
  ) {
    return NextResponse.json(
      {
        error:
          "Sellers cannot self-approve or publish a listing directly. Listings remain private until required records pass review.",
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const propertyType = typeof body.propertyType === "string" ? body.propertyType.trim() : "Residential";
  const barangay = typeof body.barangay === "string" ? body.barangay.trim() : "";
  const price = Number(body.price);
  const area = Number(body.area);
  const roadAccess = (typeof body.roadAccess === "string" ? body.roadAccess : "BARANGAY_ROAD") as RoadAccess;
  const utilities = typeof body.utilities === "string" ? body.utilities.trim().slice(0, 200) : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const ownershipCapacity = (
    typeof body.ownershipCapacity === "string"
      ? body.ownershipCapacity
      : "REGISTERED_OWNER"
  ) as OwnershipCapacity;
  const authorityReference =
    typeof body.authorityReference === "string"
      ? body.authorityReference.trim().slice(0, 120)
      : "";
  const ownershipDeclared = Boolean(body.ownershipDeclared);
  const submitForReview = body.submitForReview !== false;
  const rawImage = typeof body.image === "string" ? body.image.trim() : "";

  if (title.length < 6 || title.length > 120) {
    return NextResponse.json(
      { error: "Listing title must be between 6 and 120 characters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!VALID_CATEGORIES.has(propertyType)) {
    return NextResponse.json(
      { error: "Select a supported property category." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!isOfficialPanaboBarangay(barangay)) {
    return NextResponse.json(
      { error: "Select an official Panabo City barangay." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!Number.isFinite(price) || price <= 0 || price > 5_000_000_000) {
    return NextResponse.json(
      { error: "Enter a valid seller asking price in PHP greater than 0." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!Number.isFinite(area) || area <= 0 || area > 50_000_000) {
    return NextResponse.json(
      { error: "Enter a valid lot area in square meters greater than 0." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!VALID_ROAD_ACCESS.has(roadAccess)) {
    return NextResponse.json(
      { error: "Select a valid road access option." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (description.length < 15 || description.length > 2000) {
    return NextResponse.json(
      { error: "Property description must be between 15 and 2,000 characters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!VALID_CAPACITIES.has(ownershipCapacity)) {
    return NextResponse.json(
      { error: "Select a valid ownership or authority capacity." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (ownershipCapacity !== "REGISTERED_OWNER" && authorityReference.length < 3) {
    return NextResponse.json(
      { error: "Provide a reference label for your written authority to represent/sell." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (submitForReview && !ownershipDeclared) {
    return NextResponse.json(
      { error: "Confirm your seller ownership/authority declaration before submitting." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Validate optional initial demo placeholder documents (uploaded docs NEVER auto-approve)
  const checklist = createEmptyDocumentChecklist();
  const initialDocs =
    body.documents && typeof body.documents === "object"
      ? (body.documents as Record<string, { fileName?: string; mimeType?: string; fileSizeBytes?: number }>)
      : {};
  const now = new Date().toISOString();

  for (const doc of checklist) {
    const provided = initialDocs[doc.key as RequiredDocKey];
    if (provided && provided.fileName) {
      const check = validateDocumentUploadInput({
        fileName: provided.fileName,
        mimeType: provided.mimeType,
        fileSizeBytes: provided.fileSizeBytes ?? 64_000,
      });
      if (!check.valid) {
        return NextResponse.json(
          { error: `${doc.label}: ${check.error}` },
          { status: 400, headers: { "Cache-Control": "no-store" } },
        );
      }
      doc.status = "SUBMITTED";
      doc.fileName = check.sanitizedFileName;
      doc.mimeType = provided.mimeType || "application/pdf";
      doc.fileSizeBytes = provided.fileSizeBytes ?? 64_000;
      doc.version = 1;
      doc.uploadedAt = now;
      doc.uploadedBy = session.email;
      doc.isDemoPlaceholder = true;
    }
  }

  const safeImage =
    rawImage &&
    (rawImage.startsWith("https://images.unsplash.com/") ||
      rawImage.startsWith("data:image/jpeg;base64,") ||
      rawImage.startsWith("data:image/png;base64,") ||
      rawImage.startsWith("data:image/webp;base64,"))
      ? rawImage
      : DEFAULT_SAMPLE_IMAGE;

  const db = readSandboxDb();
  const nextId = Math.max(100, ...db.listings.map((l) => l.id)) + 1;
  const loc = getBarangayLocation(barangay);
  const workflowStatus: ListingWorkflowStatus = submitForReview
    ? "PENDING_REVIEW"
    : "DRAFT";

  const created: ServerListingRecord = {
    id: nextId,
    version: 1,
    title,
    description,
    propertyType,
    type: propertyType,
    price,
    area,
    barangay,
    city: YUTARA_SERVICE_AREA.city,
    province: YUTARA_SERVICE_AREA.province,
    region: YUTARA_SERVICE_AREA.region,
    country: YUTARA_SERVICE_AREA.country,
    generalAddress: formatBarangayAddress(barangay),
    latitude: loc.lat,
    longitude: loc.lng,
    parcelBoundary: buildParcelFootprint(loc.lat, loc.lng, area),
    roadAccess,
    utilities: utilities || "Seller-reported utilities pending confirmation",
    listingStatus: "CLOSED", // Private until reviewer approves and publishes
    workflowStatus,
    ownershipCapacity,
    authorityReference: authorityReference || undefined,
    ownershipDeclared,
    documents: checklist,
    discrepancyFlags: [],
    assignedReviewerEmail: "agency.officer@yutara.com",
    promoted: false,
    isSyntheticDemo: true,
    seller: session.name,
    sellerEmail: session.email,
    image: safeImage,
    imagePosition: "center",
    imageLabel: "Seller-uploaded / illustrative demo photo",
    createdAt: now,
    updatedAt: now,
  };

  const auditEntry: ListingAuditEntry = {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    listingId: created.id,
    listingVersion: 1,
    timestamp: now,
    actorEmail: session.email,
    actorName: session.name,
    actorRole: session.role,
    action: submitForReview ? "SUBMITTED" : "CREATED",
    nextStatus: workflowStatus,
    reason: submitForReview
      ? "Submitted by seller for document completeness review; remains private until approved."
      : "Saved as private draft.",
    isDemoDecision: true,
  };

  db.listings.unshift(created);
  db.auditLogs.unshift(auditEntry);
  writeSandboxDb(db);

  return NextResponse.json(
    {
      listing: toOwnerListing(created),
      message:
        workflowStatus === "PENDING_REVIEW"
          ? "Listing submitted for review. It remains private and hidden from public views until an authorized reviewer completes all required checks."
          : "Draft saved privately.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
