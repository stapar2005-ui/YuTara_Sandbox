/**
 * Typed client-side API helpers for YuTara's server route handlers.
 * All mutations and authorization decisions execute server-side with HttpOnly cookies.
 */

import type { DemoUser } from "./demo-auth";
import type { MarketplaceProperty } from "./marketplace";
import type {
  DocumentReviewStatus,
  ListingAuditEntry,
  OwnershipCapacity,
  ProgressStage,
  RequiredDocKey,
} from "./listing-workflow";
import type { ProposedPlanId } from "./site-config";

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
  reasons?: string[];
}

async function requestJson<T>(
  url: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const text = await res.text();
    const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error:
          typeof json.error === "string"
            ? json.error
            : `Request failed (${res.status})`,
        reasons: Array.isArray(json.reasons)
          ? (json.reasons as string[])
          : undefined,
      };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Unable to reach the YuTara server. Please check your connection and try again.",
    };
  }
}

export async function apiGetSession() {
  return requestJson<{ user: DemoUser | null }>("/api/auth/session");
}

export async function apiLogin(email: string, password: string) {
  return requestJson<{ user: DemoUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function apiLogout() {
  return requestJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export async function apiRegister(input: {
  name: string;
  email: string;
  password: string;
  mobile?: string;
  consent: boolean;
}) {
  return requestJson<{ user: DemoUser; notice: string }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function apiGetListings(
  scope: "public" | "mine" | "review" | "admin" = "public",
) {
  return requestJson<{ listings: MarketplaceProperty[]; count: number }>(
    `/api/listings?scope=${scope}`,
  );
}

export async function apiGetListingById(id: number | string) {
  return requestJson<{ listing: MarketplaceProperty; accessScope: string }>(
    `/api/listings/${id}`,
  );
}

export async function apiCreateListing(input: {
  title: string;
  propertyType: string;
  barangay: string;
  price: number;
  area: number;
  roadAccess: string;
  utilities?: string;
  description: string;
  ownershipCapacity: OwnershipCapacity;
  authorityReference?: string;
  ownershipDeclared: boolean;
  submitForReview: boolean;
  image?: string;
  documents?: Partial<
    Record<
      RequiredDocKey,
      { fileName: string; mimeType?: string; fileSizeBytes?: number }
    >
  >;
}) {
  return requestJson<{ listing: MarketplaceProperty; message: string }>(
    "/api/listings",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function apiUpdateListing(
  id: number,
  patch: Record<string, unknown>,
) {
  return requestJson<{
    listing: MarketplaceProperty;
    reReviewTriggered?: boolean;
    message: string;
  }>(`/api/listings/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function apiUploadListingDocument(
  listingId: number,
  input: {
    documentKey: RequiredDocKey;
    fileName: string;
    mimeType?: string;
    fileSizeBytes?: number;
    note?: string;
  },
) {
  return requestJson<{
    listing: MarketplaceProperty;
    reReviewTriggered?: boolean;
    message: string;
  }>(`/api/listings/${listingId}/documents`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function apiReviewListing(
  listingId: number,
  input: {
    action:
      | "start_review"
      | "review_document"
      | "flag_discrepancy"
      | "resolve_discrepancies"
      | "request_correction"
      | "approve_for_publication"
      | "publish"
      | "suspend"
      | "reject"
      | "archive";
    documentKey?: RequiredDocKey;
    documentStatus?: DocumentReviewStatus;
    note?: string;
    reason?: string;
    discrepancy?: string;
    confirmDestructive?: boolean;
  },
) {
  return requestJson<{
    listing: MarketplaceProperty;
    isDemoDecision: boolean;
    message?: string;
  }>(`/api/listings/${listingId}/review`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function apiModerateListing(
  listingId: number,
  input: { action: "suspend" | "archive"; reason: string; confirmDestructive: boolean },
) {
  return requestJson<{ listing: MarketplaceProperty }>(
    `/api/listings/${listingId}/moderate`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function apiGetListingAudit(listingId: number) {
  return requestJson<{ auditLogs: ListingAuditEntry[] }>(
    `/api/listings/${listingId}/audit`,
  );
}

export interface ApiInquiry {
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

export async function apiGetInquiries() {
  return requestJson<{ inquiries: ApiInquiry[] }>("/api/inquiries");
}

export async function apiSendInquiry(propertyId: number, message: string) {
  return requestJson<{
    inquiry: ApiInquiry;
    progressId: string;
    message: string;
  }>("/api/inquiries", {
    method: "POST",
    body: JSON.stringify({ propertyId, message }),
  });
}

export async function apiReplyInquiry(id: string, reply: string) {
  return requestJson<{ inquiry: ApiInquiry }>(`/api/inquiries/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ reply }),
  });
}

export interface ApiSiteVisit {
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

export async function apiGetSiteVisits() {
  return requestJson<{ siteVisits: ApiSiteVisit[] }>("/api/site-visits");
}

export async function apiRequestSiteVisit(input: {
  propertyId: number;
  preferredDate?: string;
  message?: string;
}) {
  return requestJson<{ siteVisit: ApiSiteVisit; message: string }>(
    "/api/site-visits",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function apiUpdateSiteVisit(
  id: string,
  input: { status: "CONFIRMED" | "DECLINED" | "CANCELLED"; responseNote?: string },
) {
  return requestJson<{ siteVisit: ApiSiteVisit }>(`/api/site-visits/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export interface ApiProgressRecord {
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
  events: {
    id: string;
    at: string;
    actorEmail: string;
    actorRole: string;
    stage: ProgressStage;
    note: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export async function apiGetProgress() {
  return requestJson<{
    records: ApiProgressRecord[];
    productionReviewerEnabled: boolean;
    liveBrokerReferralEnabled: boolean;
    completionDisclaimer: string;
  }>("/api/progress");
}

export async function apiUpdateProgress(
  id: string,
  input: { stage: ProgressStage; note?: string; cancellationReason?: string },
) {
  return requestJson<{ record: ApiProgressRecord }>(`/api/progress/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function apiSubmitPricingInterest(input: {
  planId: ProposedPlanId;
  roleType: "BUYER" | "SELLER" | "BROKER" | "EVALUATOR";
  willingnessToPay: "YES_AT_PROPOSED" | "YES_IF_LOWER" | "UNDECIDED" | "NO";
  note?: string;
}) {
  return requestJson<{
    recorded: boolean;
    id: string;
    chargedAmountPhp: number;
    message: string;
  }>("/api/pricing-interest", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function apiReportListing(input: {
  propertyId: number;
  category:
    | "SUSPECTED_FRAUD"
    | "OWNERSHIP_DISPUTE"
    | "INACCURATE_DETAILS"
    | "DUPLICATE_LISTING"
    | "OTHER";
  details: string;
}) {
  return requestJson<{ id: string; status: string; message: string }>(
    "/api/reports",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}

export async function apiSubmitContact(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  return requestJson<{ id: string; message: string }>("/api/contact", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
