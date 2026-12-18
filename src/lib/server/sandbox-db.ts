/**
 * Isolated Server-Side Sandbox Persistence Layer.
 *
 * Persists demo listings, document checklists, audit logs, users, inquiries,
 * site-visit requests, 5-stage progress trackers, pricing-interest responses,
 * and suspicious-listing reports in an isolated local JSON file
 * (.yutara-sandbox-data/db.json, falling back to /tmp on read-only serverless
 * runtimes such as Vercel).
 *
 * Strictly isolated from production databases, external emails, and real payments.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import type { DemoRole } from "../demo-auth";
import {
  getInitialProperties,
  type MarketplaceProperty,
} from "../marketplace";
import {
  isListingPubliclyVisible,
  summarizeDocumentChecklist,
  type ListingAuditEntry,
  type ListingDocumentRecord,
  type ListingWorkflowStatus,
  type OwnershipCapacity,
  type ProgressStage,
} from "../listing-workflow";
import { getReviewerDecisionLabel, getServerFeatureFlags } from "./feature-flags";
import { hashPassword } from "./session";
import type { ProposedPlanId } from "../site-config";

export interface ServerUserRecord {
  id: string;
  email: string;
  name: string;
  role: DemoRole;
  mobile?: string;
  passwordHash: string;
  status: "ACTIVE" | "SUSPENDED";
  isSeededDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServerListingRecord extends MarketplaceProperty {
  version: number;
  workflowStatus: ListingWorkflowStatus;
  ownershipCapacity: OwnershipCapacity;
  ownershipDeclared: boolean;
  documents: ListingDocumentRecord[];
  discrepancyFlags: string[];
  assignedReviewerEmail?: string;
  approvedBy?: string;
  publishedBy?: string;
  sellerEmail: string;
}

export interface ServerInquiryRecord {
  id: string;
  propertyId: number;
  propertyTitle: string;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  message: string;
  reply?: string;
  status: "NEW" | "REPLIED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

export interface ServerSiteVisitRecord {
  id: string;
  propertyId: number;
  propertyTitle: string;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  preferredDate?: string;
  message: string;
  status: "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED";
  responseNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProgressEventRecord {
  id: string;
  at: string;
  actorEmail: string;
  actorRole: string;
  stage: ProgressStage;
  note: string;
}

export interface ServerProgressRecord {
  id: string;
  propertyId: number;
  propertyTitle: string;
  barangay: string;
  city: string;
  image: string;
  askingPrice: number;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  stage: ProgressStage;
  brokerReferralAvailable: boolean;
  cancellationReason?: string;
  events: ProgressEventRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface PricingInterestRecord {
  id: string;
  planId: ProposedPlanId;
  roleType: "BUYER" | "SELLER" | "BROKER" | "EVALUATOR";
  willingnessToPay: "YES_AT_PROPOSED" | "YES_IF_LOWER" | "UNDECIDED" | "NO";
  note?: string;
  submittedByEmail?: string;
  createdAt: string;
}

export interface ListingReportRecord {
  id: string;
  propertyId: number;
  propertyTitle: string;
  category:
    | "SUSPECTED_FRAUD"
    | "OWNERSHIP_DISPUTE"
    | "INACCURATE_DETAILS"
    | "DUPLICATE_LISTING"
    | "OTHER";
  details: string;
  reporterEmail: string;
  status: "OPEN" | "ESCALATED" | "RESOLVED" | "DISMISSED";
  escalationNote?: string;
  handledBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactSubmissionRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface SandboxDatabase {
  schemaVersion: number;
  users: ServerUserRecord[];
  listings: ServerListingRecord[];
  auditLogs: ListingAuditEntry[];
  inquiries: ServerInquiryRecord[];
  siteVisits: ServerSiteVisitRecord[];
  progressRecords: ServerProgressRecord[];
  pricingInterest: PricingInterestRecord[];
  reports: ListingReportRecord[];
  contactSubmissions: ContactSubmissionRecord[];
}

const SCHEMA_VERSION = 2;

function getDemoPassword(): string {
  return process.env.DEMO_ACCOUNT_PASSWORD?.trim() || "12345";
}

function buildSeededUsers(): ServerUserRecord[] {
  const demoPw = getDemoPassword();
  const now = "2026-03-01T08:00:00.000Z";
  const make = (
    id: string,
    email: string,
    name: string,
    role: DemoRole,
    salt: string,
  ): ServerUserRecord => ({
    id,
    email,
    name,
    role,
    passwordHash: hashPassword(demoPw, salt),
    status: "ACTIVE",
    isSeededDemo: true,
    createdAt: now,
    updatedAt: now,
  });

  return [
    make("USR-DEMO-ADMIN", "admin@yutara.com", "YuTara Admin (Demo)", "ADMIN", "yutara-demo-salt-admin01"),
    make("USR-DEMO-BUYER", "buyer@yutara.com", "Juan Buyer (Demo)", "USER", "yutara-demo-salt-buyer01"),
    make("USR-DEMO-SELLER", "seller@yutara.com", "Maria Seller (Demo)", "USER", "yutara-demo-salt-seller1"),
    make("USR-DEMO-REV1", "agency.admin@yutara.com", "Demo Reviewer Lead", "AGENCY_ADMIN", "yutara-demo-salt-revadm1"),
    make("USR-DEMO-REV2", "agency.officer@yutara.com", "Demo Review Officer", "AGENCY_OFFICER", "yutara-demo-salt-revoff1"),
    make("USR-DEMO-REV3", "agency.processor@yutara.com", "Demo Review Processor", "AGENCY_PROCESSOR", "yutara-demo-salt-revprc1"),
  ];
}

function buildSeededListings(): ServerListingRecord[] {
  return getInitialProperties().map((prop) => ({
    ...prop,
    version: prop.version ?? 1,
    workflowStatus: prop.workflowStatus ?? "PUBLISHED",
    ownershipCapacity: prop.ownershipCapacity ?? "REGISTERED_OWNER",
    ownershipDeclared: prop.ownershipDeclared ?? true,
    documents: prop.documents ? prop.documents.map((d) => ({ ...d })) : [],
    discrepancyFlags: prop.discrepancyFlags ? [...prop.discrepancyFlags] : [],
    assignedReviewerEmail: "agency.officer@yutara.com",
    sellerEmail: prop.sellerEmail || "seller@yutara.com",
    approvedBy:
      prop.workflowStatus === "PUBLISHED" ? "agency.officer@yutara.com" : undefined,
    publishedBy:
      prop.workflowStatus === "PUBLISHED" ? "agency.officer@yutara.com" : undefined,
  }));
}

function buildSeededAuditLogs(listings: ServerListingRecord[]): ListingAuditEntry[] {
  const logs: ListingAuditEntry[] = [];
  for (const listing of listings) {
    if (listing.workflowStatus === "PUBLISHED") {
      logs.push({
        id: `AUD-SEED-${listing.id}`,
        listingId: listing.id,
        listingVersion: 1,
        timestamp: "2026-03-01T08:00:00.000Z",
        actorEmail: "agency.officer@yutara.com",
        actorName: "Demo Review Officer",
        actorRole: "AGENCY_OFFICER",
        action: "PUBLISHED",
        previousStatus: "APPROVED_FOR_PUBLICATION",
        nextStatus: "PUBLISHED",
        reason: "Seeded synthetic Panabo demo listing (sample placeholder records reviewed in Demo mode).",
        isDemoDecision: true,
      });
    } else if (listing.workflowStatus === "NEEDS_CORRECTION") {
      logs.push({
        id: `AUD-SEED-${listing.id}`,
        listingId: listing.id,
        listingVersion: 1,
        timestamp: "2026-03-04T14:00:00.000Z",
        actorEmail: "agency.officer@yutara.com",
        actorName: "Demo Review Officer",
        actorRole: "AGENCY_OFFICER",
        action: "CORRECTION_REQUESTED",
        previousStatus: "UNDER_REVIEW",
        nextStatus: "NEEDS_CORRECTION",
        reason: listing.correctionSummary || "Missing tax clearance placeholder.",
        isDemoDecision: true,
      });
    }
  }
  return logs;
}

function createInitialDb(): SandboxDatabase {
  const listings = buildSeededListings();
  const seededProgress: ServerProgressRecord[] = [
    {
      id: "YTR-PRG-DEMO01",
      propertyId: 1,
      propertyTitle: listings[0]?.title || "Quiet family lot near the city center",
      barangay: listings[0]?.barangay || "San Vicente",
      city: "Panabo City",
      image: listings[0]?.image || "",
      askingPrice: listings[0]?.price || 2500000,
      buyerEmail: "buyer@yutara.com",
      buyerName: "Juan Buyer (Demo)",
      sellerEmail: "seller@yutara.com",
      sellerName: listings[0]?.seller || "Maya Santos (Sample Seller)",
      stage: "DOCUMENTS_REQUESTED",
      brokerReferralAvailable: false,
      events: [
        {
          id: "PEVT-SEED-1",
          at: "2026-03-05T09:00:00.000Z",
          actorEmail: "buyer@yutara.com",
          actorRole: "USER",
          stage: "INQUIRY_RECEIVED",
          note: "Sample inquiry received in Demo mode (non-binding interest, no payment collected).",
        },
        {
          id: "PEVT-SEED-2",
          at: "2026-03-06T10:00:00.000Z",
          actorEmail: "seller@yutara.com",
          actorRole: "USER",
          stage: "DOCUMENTS_REQUESTED",
          note: "Buyer requested sample property documents for review before scheduling a site visit.",
        },
      ],
      createdAt: "2026-03-05T09:00:00.000Z",
      updatedAt: "2026-03-06T10:00:00.000Z",
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    users: buildSeededUsers(),
    listings,
    auditLogs: buildSeededAuditLogs(listings),
    inquiries: [
      {
        id: "INQ-DEMO-1",
        propertyId: 1,
        propertyTitle: listings[0]?.title || "Quiet family lot near the city center",
        buyerEmail: "buyer@yutara.com",
        buyerName: "Juan Buyer (Demo)",
        sellerEmail: "seller@yutara.com",
        sellerName: listings[0]?.seller || "Maya Santos (Sample Seller)",
        message: "Sample inquiry: Could we review the general lot access and schedule a Panabo site visit?",
        status: "NEW",
        createdAt: "2026-03-05T09:00:00.000Z",
        updatedAt: "2026-03-05T09:00:00.000Z",
      },
    ],
    siteVisits: [],
    progressRecords: seededProgress,
    pricingInterest: [],
    reports: [],
    contactSubmissions: [],
  };
}

function resolveDbPath(): string {
  if (process.env.YUTARA_SANDBOX_DB_PATH?.trim()) {
    return process.env.YUTARA_SANDBOX_DB_PATH.trim();
  }
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) {
    return join(tmpdir(), "yutara-sandbox-data", "db.json");
  }
  return join(process.cwd(), ".yutara-sandbox-data", "db.json");
}

// Keep singleton in globalThis so hot reloads & route handlers share coherent state
const globalStore = globalThis as unknown as {
  __yutaraSandboxDb?: SandboxDatabase;
  __yutaraSandboxDbPath?: string;
};

function persistDb(db: SandboxDatabase): void {
  const dbPath = resolveDbPath();
  globalStore.__yutaraSandboxDb = db;
  globalStore.__yutaraSandboxDbPath = dbPath;
  try {
    mkdirSync(dirname(dbPath), { recursive: true });
    writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // On strictly read-only environments, keep in-memory state without throwing unhandled errors.
  }
}

export function readSandboxDb(): SandboxDatabase {
  const dbPath = resolveDbPath();
  if (globalStore.__yutaraSandboxDb && globalStore.__yutaraSandboxDbPath === dbPath) {
    return globalStore.__yutaraSandboxDb;
  }
  if (existsSync(dbPath)) {
    try {
      const parsed = JSON.parse(readFileSync(dbPath, "utf8")) as SandboxDatabase;
      if (parsed && parsed.schemaVersion === SCHEMA_VERSION && Array.isArray(parsed.listings)) {
        globalStore.__yutaraSandboxDb = parsed;
        globalStore.__yutaraSandboxDbPath = dbPath;
        return parsed;
      }
    } catch {
      // Corrupted sandbox file -> re-seed cleanly
    }
  }
  const initial = createInitialDb();
  persistDb(initial);
  return initial;
}

export function writeSandboxDb(db: SandboxDatabase): void {
  persistDb(db);
}

export function resetSandboxDb(): SandboxDatabase {
  const fresh = createInitialDb();
  persistDb(fresh);
  return fresh;
}

/**
 * Public-safe projection:
 * Strips private document metadata, file references, internal reviewer notes,
 * seller email, and authority reference numbers so sensitive records NEVER
 * leak to public callers.
 */
export function toPublicListing(
  record: ServerListingRecord,
): MarketplaceProperty | null {
  if (!isListingPubliclyVisible(record)) {
    return null;
  }
  const checklist = summarizeDocumentChecklist(record.documents);
  const flags = getServerFeatureFlags();
  return {
    id: record.id,
    version: record.version,
    title: record.title,
    description: record.description,
    propertyType: record.propertyType,
    type: record.type || record.propertyType,
    price: record.price,
    area: record.area,
    barangay: record.barangay,
    city: record.city,
    province: record.province,
    region: record.region,
    country: record.country,
    generalAddress: record.generalAddress,
    latitude: record.latitude,
    longitude: record.longitude,
    parcelBoundary: record.parcelBoundary,
    roadAccess: record.roadAccess,
    utilities: record.utilities,
    listingStatus: "OPEN_FOR_OFFERS",
    workflowStatus: "PUBLISHED",
    documentReviewLabel: getReviewerDecisionLabel(flags),
    documentChecklistSummary: {
      totalRequired: checklist.totalRequired,
      reviewedCount: checklist.reviewedCount,
      missingCount: checklist.missingCount,
      summaryText: checklist.summaryText,
    },
    promoted: Boolean(record.promoted),
    isSyntheticDemo: record.isSyntheticDemo ?? true,
    seller: record.seller,
    image: record.image,
    imagePosition: record.imagePosition,
    imageLabel: record.imageLabel || "Illustrative demo photo",
    promotionUntil: record.promotionUntil,
    promotionDays: record.promotionDays,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    approvedAt: record.approvedAt,
    publishedAt: record.publishedAt,
  };
}

/**
 * Owner projection:
 * Shows owner's own listing status, their own document submission status,
 * and concise seller-facing correction summary, while keeping internal reviewer
 * notes scoped cleanly.
 */
export function toOwnerListing(record: ServerListingRecord): MarketplaceProperty {
  const checklist = summarizeDocumentChecklist(record.documents);
  return {
    ...record,
    documentReviewLabel:
      record.workflowStatus === "PUBLISHED" ||
      record.workflowStatus === "APPROVED_FOR_PUBLICATION"
        ? getReviewerDecisionLabel()
        : undefined,
    documentChecklistSummary: {
      totalRequired: checklist.totalRequired,
      reviewedCount: checklist.reviewedCount,
      missingCount: checklist.missingCount,
      summaryText: checklist.summaryText,
    },
    // Expose safe document status without internal-only reviewer remarks if unapproved
    documents: record.documents.map((doc) => ({
      ...doc,
      reviewerNote:
        doc.status === "NEEDS_CORRECTION" || doc.status === "REJECTED"
          ? doc.reviewerNote
          : undefined,
    })),
  };
}

/**
 * Reviewer projection:
 * Available strictly to assigned authorized reviewers.
 */
export function toReviewerListing(record: ServerListingRecord): ServerListingRecord {
  const checklist = summarizeDocumentChecklist(record.documents);
  return {
    ...record,
    documentChecklistSummary: {
      totalRequired: checklist.totalRequired,
      reviewedCount: checklist.reviewedCount,
      missingCount: checklist.missingCount,
      summaryText: checklist.summaryText,
    },
  };
}

/**
 * Admin moderation projection:
 * Admin manages accounts & reports/moderation ONLY — raw private seller document
 * numbers/internal professional review notes stay scoped to assigned reviewers.
 */
export function toAdminModerationListing(
  record: ServerListingRecord,
): MarketplaceProperty {
  const checklist = summarizeDocumentChecklist(record.documents);
  return {
    id: record.id,
    version: record.version,
    title: record.title,
    description: record.description,
    propertyType: record.propertyType,
    type: record.type || record.propertyType,
    price: record.price,
    area: record.area,
    barangay: record.barangay,
    city: record.city,
    province: record.province,
    region: record.region,
    country: record.country,
    generalAddress: record.generalAddress,
    latitude: record.latitude,
    longitude: record.longitude,
    roadAccess: record.roadAccess,
    utilities: record.utilities,
    listingStatus: record.listingStatus,
    workflowStatus: record.workflowStatus,
    documentChecklistSummary: {
      totalRequired: checklist.totalRequired,
      reviewedCount: checklist.reviewedCount,
      missingCount: checklist.missingCount,
      summaryText: checklist.summaryText,
    },
    suspensionReason: record.suspensionReason,
    correctionSummary: record.correctionSummary,
    promoted: record.promoted,
    isSyntheticDemo: record.isSyntheticDemo,
    seller: record.seller,
    sellerEmail: record.sellerEmail,
    image: record.image,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function sanitizeUserForClient(user: ServerUserRecord) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    isSeededDemo: user.isSeededDemo,
    createdAt: user.createdAt,
  };
}
