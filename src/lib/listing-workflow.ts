/**
 * Authoritative YuTara Listing State Machine, Document Checklist,
 * Publication Gate, Material-Edit Re-Review Rules, and 5-Stage Progress Tracker.
 *
 * Pure module with zero DOM or storage side effects so it runs identically
 * in API route handlers, server checks, UI components, and automated tests.
 */

export type ListingWorkflowStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PENDING_REVIEW"
  | "NEEDS_CORRECTION"
  | "UNDER_REVIEW"
  | "APPROVED_FOR_PUBLICATION"
  | "PUBLISHED"
  | "SUSPENDED"
  | "REJECTED"
  | "ARCHIVED";

export type DocumentReviewStatus =
  | "NOT_SUBMITTED"
  | "SUBMITTED"
  | "NEEDS_REVIEW"
  | "NEEDS_CORRECTION"
  | "REVIEWED"
  | "REJECTED";

export type RequiredDocKey =
  | "seller_id"
  | "ownership_authority"
  | "land_title"
  | "tax_record";

export type OwnershipCapacity =
  | "REGISTERED_OWNER"
  | "AUTHORIZED_REPRESENTATIVE"
  | "CO_OWNER_WITH_CONSENT"
  | "ESTATE_REPRESENTATIVE";

export interface ListingDocumentRecord {
  key: RequiredDocKey;
  label: string;
  required: true;
  status: DocumentReviewStatus;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  isDemoPlaceholder: boolean;
  version: number;
  uploadedAt?: string;
  uploadedBy?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewerNote?: string;
}

export interface ListingAuditEntry {
  id: string;
  listingId: number;
  listingVersion: number;
  timestamp: string;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  action:
    | "CREATED"
    | "SUBMITTED"
    | "DOCUMENT_UPLOADED"
    | "DOCUMENT_REVIEWED"
    | "DISCREPANCY_FLAGGED"
    | "DISCREPANCY_RESOLVED"
    | "CORRECTION_REQUESTED"
    | "MATERIAL_EDIT_REQUIRES_REREVIEW"
    | "APPROVED_FOR_PUBLICATION"
    | "PUBLISHED"
    | "SUSPENDED"
    | "REJECTED"
    | "ARCHIVED"
    | "FEATURE_UPDATED";
  previousStatus?: string;
  nextStatus?: string;
  documentKey?: RequiredDocKey;
  reason?: string;
  isDemoDecision: boolean;
}

export interface WorkflowListingCore {
  id: number;
  version: number;
  title: string;
  propertyType: string;
  barangay: string;
  area: number;
  price: number;
  roadAccess: string;
  utilities?: string;
  description: string;
  latitude: number;
  longitude: number;
  sellerEmail: string;
  ownershipCapacity: OwnershipCapacity;
  authorityReference?: string;
  ownershipDeclared: boolean;
  workflowStatus: ListingWorkflowStatus;
  documents: ListingDocumentRecord[];
  discrepancyFlags: string[];
  correctionSummary?: string;
  suspensionReason?: string;
  approvedAt?: string;
  approvedBy?: string;
  publishedAt?: string;
  publishedBy?: string;
  promoted?: boolean;
  isSyntheticDemo?: boolean;
}

export const REQUIRED_DOCUMENT_SPECS: readonly {
  key: RequiredDocKey;
  label: string;
  shortLabel: string;
  description: string;
  demoSampleName: string;
}[] = [
  {
    key: "seller_id",
    label: "Seller identity / government-issued ID",
    shortLabel: "Seller ID",
    description:
      "Identity record where justified and legally permitted. In Demo mode, attach a synthetic sample placeholder only — never upload a real National ID / PhilSys card.",
    demoSampleName: "sample-seller-id-placeholder.pdf",
  },
  {
    key: "ownership_authority",
    label: "Proof of ownership or written authority to represent/sell",
    shortLabel: "Ownership / Authority",
    description:
      "Record showing owner standing or signed written authority (e.g., SPA / authorization) to represent the property.",
    demoSampleName: "sample-authority-placeholder.pdf",
  },
  {
    key: "land_title",
    label: "Land title (TCT/OCT or supporting title record)",
    shortLabel: "Land Title",
    description:
      "Transfer Certificate of Title (TCT), Original Certificate of Title (OCT), or supporting title documentation for completeness review.",
    demoSampleName: "sample-title-record-placeholder.pdf",
  },
  {
    key: "tax_record",
    label: "Property tax declaration and clearance",
    shortLabel: "Tax Declaration / Clearance",
    description:
      "Latest tax declaration and real property tax clearance or applicable supporting tax record.",
    demoSampleName: "sample-tax-clearance-placeholder.pdf",
  },
] as const;

export const LISTING_WORKFLOW_LABELS: Record<ListingWorkflowStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  PENDING_REVIEW: "Pending Review",
  NEEDS_CORRECTION: "Needs Correction",
  UNDER_REVIEW: "Under Review",
  APPROVED_FOR_PUBLICATION: "Approved for Publication",
  PUBLISHED: "Published",
  SUSPENDED: "Suspended",
  REJECTED: "Rejected",
  ARCHIVED: "Archived",
};

export const DOCUMENT_STATUS_LABELS: Record<DocumentReviewStatus, string> = {
  NOT_SUBMITTED: "Missing",
  SUBMITTED: "Submitted",
  NEEDS_REVIEW: "Pending Review",
  NEEDS_CORRECTION: "Needs Correction",
  REVIEWED: "Reviewed",
  REJECTED: "Rejected",
};

export const OWNERSHIP_CAPACITY_LABELS: Record<OwnershipCapacity, string> = {
  REGISTERED_OWNER: "Registered property owner",
  AUTHORIZED_REPRESENTATIVE: "Authorized representative (with written authority)",
  CO_OWNER_WITH_CONSENT: "Co-owner with documented consent",
  ESTATE_REPRESENTATIVE: "Authorized estate / heir representative",
};

export function createEmptyDocumentChecklist(): ListingDocumentRecord[] {
  return REQUIRED_DOCUMENT_SPECS.map((spec) => ({
    key: spec.key,
    label: spec.label,
    required: true,
    status: "NOT_SUBMITTED",
    isDemoPlaceholder: true,
    version: 0,
  }));
}

export function createReviewedDemoChecklist(
  reviewerEmail = "agency.officer@yutara.com",
  timestamp = "2026-03-01T08:00:00.000Z",
): ListingDocumentRecord[] {
  return REQUIRED_DOCUMENT_SPECS.map((spec) => ({
    key: spec.key,
    label: spec.label,
    required: true,
    status: "REVIEWED",
    fileName: spec.demoSampleName,
    mimeType: "application/pdf",
    fileSizeBytes: 128_000,
    isDemoPlaceholder: true,
    version: 1,
    uploadedAt: timestamp,
    uploadedBy: "seller@yutara.com",
    reviewedAt: timestamp,
    reviewedBy: reviewerEmail,
    reviewerNote:
      "Demo document review — synthetic sample placeholder checked for completeness only.",
  }));
}

export interface DocumentChecklistSummary {
  totalRequired: number;
  reviewedCount: number;
  submittedCount: number;
  missingCount: number;
  needsCorrectionCount: number;
  rejectedCount: number;
  isCompleteForApproval: boolean;
  missingLabels: string[];
  unreviewedLabels: string[];
  summaryText: string;
}

export function summarizeDocumentChecklist(
  documents: ListingDocumentRecord[],
): DocumentChecklistSummary {
  const byKey = new Map(documents.map((doc) => [doc.key, doc]));
  let reviewedCount = 0;
  let submittedCount = 0;
  let missingCount = 0;
  let needsCorrectionCount = 0;
  let rejectedCount = 0;
  const missingLabels: string[] = [];
  const unreviewedLabels: string[] = [];

  for (const spec of REQUIRED_DOCUMENT_SPECS) {
    const doc = byKey.get(spec.key);
    const status: DocumentReviewStatus = doc?.status ?? "NOT_SUBMITTED";
    if (status === "REVIEWED") {
      reviewedCount += 1;
    } else {
      unreviewedLabels.push(`${spec.shortLabel} (${DOCUMENT_STATUS_LABELS[status]})`);
      if (status === "NOT_SUBMITTED") {
        missingCount += 1;
        missingLabels.push(spec.shortLabel);
      } else if (status === "SUBMITTED" || status === "NEEDS_REVIEW") {
        submittedCount += 1;
      } else if (status === "NEEDS_CORRECTION") {
        needsCorrectionCount += 1;
      } else if (status === "REJECTED") {
        rejectedCount += 1;
      }
    }
  }

  const totalRequired = REQUIRED_DOCUMENT_SPECS.length;
  const isCompleteForApproval = reviewedCount === totalRequired;

  const parts: string[] = [`${reviewedCount}/${totalRequired} reviewed`];
  if (missingCount > 0) parts.push(`${missingCount} missing`);
  if (submittedCount > 0) parts.push(`${submittedCount} pending review`);
  if (needsCorrectionCount > 0) parts.push(`${needsCorrectionCount} needs correction`);
  if (rejectedCount > 0) parts.push(`${rejectedCount} rejected`);
  if (!isCompleteForApproval) parts.push("incomplete");

  return {
    totalRequired,
    reviewedCount,
    submittedCount,
    missingCount,
    needsCorrectionCount,
    rejectedCount,
    isCompleteForApproval,
    missingLabels,
    unreviewedLabels,
    summaryText: parts.join(" · "),
  };
}

/**
 * Authoritative public visibility rule:
 * ONLY listings explicitly in PUBLISHED state are visible in public lists,
 * maps, search results, saved lists, or direct ID/URL requests.
 */
export function isListingPubliclyVisible(
  listing: Pick<WorkflowListingCore, "workflowStatus">,
): boolean {
  return listing.workflowStatus === "PUBLISHED";
}

/**
 * Featured placement applies ONLY to an eligible published listing
 * and never overrides or bypasses document review.
 */
export function canFeatureListing(
  listing: Pick<WorkflowListingCore, "workflowStatus">,
): boolean {
  return isListingPubliclyVisible(listing);
}

export interface PublicationEligibilityResult {
  eligible: boolean;
  reasons: string[];
  checklist: DocumentChecklistSummary;
}

/**
 * Authoritative publication gate:
 * Every required document MUST be explicitly REVIEWED by an authorized reviewer,
 * seller authority must be documented, core facts valid, and zero discrepancies open.
 * Uploading files alone NEVER satisfies this gate.
 */
export function evaluatePublicationEligibility(
  listing: WorkflowListingCore,
): PublicationEligibilityResult {
  const checklist = summarizeDocumentChecklist(listing.documents);
  const reasons: string[] = [];

  if (!listing.title || listing.title.trim().length < 6) {
    reasons.push("Listing title is missing or too short.");
  }
  if (!listing.barangay || !listing.barangay.trim()) {
    reasons.push("Panabo City barangay is required.");
  }
  if (!Number.isFinite(listing.price) || listing.price <= 0) {
    reasons.push("Seller asking price must be greater than ₱0.");
  }
  if (!Number.isFinite(listing.area) || listing.area <= 0) {
    reasons.push("Lot area must be greater than 0 sqm.");
  }
  if (!listing.ownershipDeclared) {
    reasons.push("Seller ownership or authority declaration has not been confirmed.");
  }
  if (
    listing.ownershipCapacity !== "REGISTERED_OWNER" &&
    (!listing.authorityReference || listing.authorityReference.trim().length < 3)
  ) {
    reasons.push("Written authority reference is required for non-owner representatives.");
  }
  if (listing.discrepancyFlags && listing.discrepancyFlags.length > 0) {
    reasons.push(
      `Unresolved discrepancies block approval: ${listing.discrepancyFlags.join("; ")}.`,
    );
  }
  if (!checklist.isCompleteForApproval) {
    reasons.push(
      `All 4 required records must be individually reviewed before approval (${checklist.unreviewedLabels.join(", ")}).`,
    );
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    checklist,
  };
}

const MATERIAL_FIELDS: readonly (keyof WorkflowListingCore)[] = [
  "title",
  "propertyType",
  "barangay",
  "area",
  "price",
  "roadAccess",
  "utilities",
  "description",
  "latitude",
  "longitude",
  "ownershipCapacity",
  "authorityReference",
];

/**
 * Detects edits to material facts or documents.
 * Any material revision on an APPROVED_FOR_PUBLICATION or PUBLISHED listing
 * invalidates stale approval and returns it to PENDING_REVIEW.
 */
export function hasMaterialListingChange(
  existing: WorkflowListingCore,
  patch: Partial<WorkflowListingCore>,
): boolean {
  for (const field of MATERIAL_FIELDS) {
    if (patch[field] !== undefined && patch[field] !== existing[field]) {
      return true;
    }
  }
  return false;
}

export function shouldInvalidateApproval(
  currentStatus: ListingWorkflowStatus,
): boolean {
  return (
    currentStatus === "APPROVED_FOR_PUBLICATION" ||
    currentStatus === "PUBLISHED"
  );
}

/**
 * Validates demo placeholder filenames and rejects patterns that resemble
 * real Philippine National ID (PSN) numbers or unsafe file types.
 */
const ALLOWED_UPLOAD_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const REAL_PSN_PATTERN = /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/;

export function validateDocumentUploadInput(input: {
  fileName: string;
  mimeType?: string;
  fileSizeBytes?: number;
  note?: string;
}): { valid: boolean; error?: string; sanitizedFileName?: string } {
  const rawName = (input.fileName || "").trim();
  if (!rawName || rawName.length > 160) {
    return { valid: false, error: "Provide a valid file name (1–160 characters)." };
  }
  const baseName = rawName.replace(/^.*[\\/]/, "");
  const dotIdx = baseName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? baseName.slice(dotIdx).toLowerCase() : "";
  if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: "Allowed formats are PDF, JPG, JPEG, and PNG only.",
    };
  }
  const size = input.fileSizeBytes ?? 0;
  if (!Number.isFinite(size) || size < 0 || size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      error: "File size must not exceed 5 MB.",
    };
  }
  if (
    REAL_PSN_PATTERN.test(baseName) ||
    (input.note && REAL_PSN_PATTERN.test(input.note))
  ) {
    return {
      valid: false,
      error:
        "Do not enter or upload real National ID / PhilSys numbers in this sandbox. Use sample placeholders only.",
    };
  }
  const sanitizedFileName = baseName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return { valid: true, sanitizedFileName };
}

/**
 * Revised 5-stage progress tracker (replaces legacy 13-stage escrow pipeline).
 * Completion is reported progress only — not proof of ownership transfer,
 * payment, or legal closing.
 */
export type ProgressStage =
  | "INQUIRY_RECEIVED"
  | "DOCUMENTS_REQUESTED"
  | "DOCUMENTS_SUBMITTED"
  | "PARTNER_BROKER_REVIEW"
  | "RECORDED_COMPLETE"
  | "CANCELLED";

export const PROGRESS_STAGE_ORDER: readonly ProgressStage[] = [
  "INQUIRY_RECEIVED",
  "DOCUMENTS_REQUESTED",
  "DOCUMENTS_SUBMITTED",
  "PARTNER_BROKER_REVIEW",
  "RECORDED_COMPLETE",
] as const;

export function getProgressStageLabel(
  stage: ProgressStage,
  productionReviewerEnabled = false,
): string {
  switch (stage) {
    case "INQUIRY_RECEIVED":
      return "Inquiry received";
    case "DOCUMENTS_REQUESTED":
      return "Documents requested";
    case "DOCUMENTS_SUBMITTED":
      return "Documents submitted";
    case "PARTNER_BROKER_REVIEW":
      return productionReviewerEnabled
        ? "Partner broker review"
        : "Partner broker review (Demo)";
    case "RECORDED_COMPLETE":
      return "Transaction recorded as complete";
    case "CANCELLED":
      return "Cancelled";
  }
}

export const PROGRESS_COMPLETION_DISCLAIMER =
  "Recorded progress is self-reported or simulated status only. It is not proof of ownership transfer, payment settlement, or legal closing.";
