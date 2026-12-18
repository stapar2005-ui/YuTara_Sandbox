/**
 * YuTara Marketplace — Revised Core Domain & E2E System Test Suite
 *
 * Verifies:
 * - Official 40 Panabo City barangays & 17 published synthetic sample listings
 * - Listing publication state machine, 4-record document checklist & material-edit re-review
 * - Non-transactional proposed pricing experiment (₱0 / ₱299 / ₱999)
 * - 5-stage progress tracking without escrow or percentage commissions
 * - Booking/site-visit validation, saved properties, inquiries & notifications
 */

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

class MockLocalStorage {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
  get length(): number {
    return this.store.size;
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
}

const mockStorage = new MockLocalStorage();
const eventListeners: Record<string, ((e: Event) => void)[]> = {};

(globalThis as unknown as { window?: unknown }).window = {
  localStorage: mockStorage,
  dispatchEvent: (event: Event) => {
    const list = eventListeners[event.type] || [];
    list.forEach((cb) => cb(event));
    return true;
  },
  addEventListener: (type: string, listener: (e: Event) => void) => {
    if (!eventListeners[type]) eventListeners[type] = [];
    eventListeners[type].push(listener);
  },
  removeEventListener: (type: string, listener: (e: Event) => void) => {
    if (!eventListeners[type]) return;
    eventListeners[type] = eventListeners[type].filter((l) => l !== listener);
  },
};

(globalThis as unknown as { Event?: unknown }).Event = class {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

import {
  getStoredSession,
  setStoredSession,
  clearStoredSession,
} from "../src/lib/demo-auth.ts";
import {
  MARKETPLACE_PROPERTIES,
  activeProperties,
  getProperty,
  isActiveListing,
  isPromotionActive,
  formatMoney,
} from "../src/lib/marketplace.ts";
import { PANABO_BARANGAYS, isOfficialPanaboBarangay } from "../src/lib/yutara-config.ts";
import {
  PROPOSED_PRICING_PLANS,
  CORE_SERVICES,
  SITE_IDENTITY,
} from "../src/lib/site-config.ts";
import {
  createEmptyDocumentChecklist,
  createReviewedDemoChecklist,
  evaluatePublicationEligibility,
  hasMaterialListingChange,
  isListingPubliclyVisible,
  summarizeDocumentChecklist,
  validateDocumentUploadInput,
  PROGRESS_STAGE_ORDER,
  getProgressStageLabel,
} from "../src/lib/listing-workflow.ts";
import { PROMO_OPTIONS } from "../src/lib/promotions.ts";
import { RESERVATION_FEE } from "../src/lib/reservation-service.ts";
import { STAGE_ORDER, stageIndex } from "../src/lib/transactions.ts";
import {
  createBookingRequest,
  respondToBookingRequest,
  cancelBookingRequest,
} from "../src/lib/booking-service.ts";
import {
  saveProperty,
  unsaveProperty,
  isPropertySaved,
} from "../src/lib/saved-properties.ts";
import { addInquiry, replyToInquiry } from "../src/lib/inquiries.ts";

describe("YuTara Marketplace Revised System Test Suite", () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  describe("1. Panabo Coverage, Seeded Inventory & Messaging", () => {
    it("covers all 40 official Panabo City barangays", () => {
      assert.strictEqual(PANABO_BARANGAYS.length, 40);
      assert.strictEqual(isOfficialPanaboBarangay("Gredu"), true);
      assert.strictEqual(isOfficialPanaboBarangay("New Visayas"), true);
      assert.strictEqual(isOfficialPanaboBarangay("Upper Licanan"), true);
      assert.strictEqual(isOfficialPanaboBarangay("Fake Barangay"), false);
    });

    it("seeds exactly 17 published synthetic sample listings plus non-published review samples", () => {
      assert.strictEqual(activeProperties.length, 17);
      assert.ok(MARKETPLACE_PROPERTIES.length > activeProperties.length);
      for (const prop of activeProperties) {
        assert.strictEqual(prop.city, "Panabo City");
        assert.strictEqual(prop.province, "Davao del Norte");
        assert.strictEqual(isActiveListing(prop), true);
        assert.strictEqual(prop.workflowStatus, "PUBLISHED");
        assert.strictEqual(isOfficialPanaboBarangay(prop.barangay), true);
      }
    });

    it("enforces exact public messaging and 6 concise services", () => {
      assert.strictEqual(SITE_IDENTITY.tagline, "Yuta ba? YuTara!");
      assert.ok(
        SITE_IDENTITY.serviceDescription.includes(
          "Find and compare land in Panabo City.",
        ),
      );
      assert.deepStrictEqual(
        CORE_SERVICES.map((s) => s.title),
        [
          "Find Properties",
          "Document Review",
          "Property Site Visits",
          "Progress Tracking",
          "Account Setup",
          "Property Information",
        ],
      );
    });
  });

  describe("2. Authoritative Listing State Machine & Publication Gate", () => {
    it("blocks approval when any required document is missing or unreviewed", () => {
      const checklist = createEmptyDocumentChecklist();
      // Mark one doc as uploaded (SUBMITTED) and one as REVIEWED, leave two missing
      checklist[0] = { ...checklist[0], status: "REVIEWED", fileName: "sample-id.pdf", version: 1 };
      checklist[1] = { ...checklist[1], status: "SUBMITTED", fileName: "sample-auth.pdf", version: 1 };

      const summary = summarizeDocumentChecklist(checklist);
      assert.strictEqual(summary.reviewedCount, 1);
      assert.strictEqual(summary.missingCount, 2);
      assert.strictEqual(summary.isCompleteForApproval, false);

      const eligibility = evaluatePublicationEligibility({
        id: 500,
        version: 1,
        title: "Sample Gredu Lot",
        propertyType: "Residential",
        barangay: "Gredu",
        area: 250,
        price: 1500000,
        roadAccess: "BARANGAY_ROAD",
        description: "Sample Panabo residential lot awaiting review.",
        latitude: 7.296,
        longitude: 125.678,
        sellerEmail: "seller@yutara.com",
        ownershipCapacity: "REGISTERED_OWNER",
        ownershipDeclared: true,
        workflowStatus: "UNDER_REVIEW",
        documents: checklist,
        discrepancyFlags: [],
      });

      assert.strictEqual(eligibility.eligible, false);
      assert.ok(eligibility.reasons.some((r) => r.includes("All 4 required records")));
    });

    it("allows approval only when all 4 required records are REVIEWED with zero discrepancies", () => {
      const reviewedChecklist = createReviewedDemoChecklist();
      const baseListing = {
        id: 501,
        version: 1,
        title: "Sample Reviewed Panabo Lot",
        propertyType: "Residential",
        barangay: "San Vicente",
        area: 220,
        price: 1950000,
        roadAccess: "BARANGAY_ROAD",
        description: "Sample Panabo lot with complete reviewed checklist.",
        latitude: 7.308,
        longitude: 125.7,
        sellerEmail: "seller@yutara.com",
        ownershipCapacity: "REGISTERED_OWNER" as const,
        ownershipDeclared: true,
        workflowStatus: "UNDER_REVIEW" as const,
        documents: reviewedChecklist,
        discrepancyFlags: [] as string[],
      };

      assert.strictEqual(evaluatePublicationEligibility(baseListing).eligible, true);
      assert.strictEqual(
        evaluatePublicationEligibility({
          ...baseListing,
          discrepancyFlags: ["Name mismatch on sample tax declaration"],
        }).eligible,
        false,
      );
    });

    it("detects material edits that invalidate prior approval", () => {
      const existing = {
        id: 502,
        version: 1,
        title: "Original Lot Title",
        propertyType: "Residential",
        barangay: "Gredu",
        area: 200,
        price: 2000000,
        roadAccess: "BARANGAY_ROAD",
        description: "Original seller description text.",
        latitude: 7.296,
        longitude: 125.678,
        sellerEmail: "seller@yutara.com",
        ownershipCapacity: "REGISTERED_OWNER" as const,
        ownershipDeclared: true,
        workflowStatus: "PUBLISHED" as const,
        documents: createReviewedDemoChecklist(),
        discrepancyFlags: [],
      };
      assert.strictEqual(hasMaterialListingChange(existing, { price: 2500000 }), true);
      assert.strictEqual(hasMaterialListingChange(existing, { area: 300 }), true);
      assert.strictEqual(hasMaterialListingChange(existing, { price: 2000000 }), false);
      assert.strictEqual(isListingPubliclyVisible(existing), true);
      assert.strictEqual(isListingPubliclyVisible({ workflowStatus: "SUSPENDED" }), false);
    });

    it("rejects unsafe file types and 16-digit National ID / PhilSys patterns in uploads", () => {
      assert.strictEqual(
        validateDocumentUploadInput({ fileName: "sample-title.pdf", fileSizeBytes: 50_000 }).valid,
        true,
      );
      assert.strictEqual(
        validateDocumentUploadInput({ fileName: "payload.exe", fileSizeBytes: 50_000 }).valid,
        false,
      );
      assert.strictEqual(
        validateDocumentUploadInput({
          fileName: "1234-5678-9012-3456.pdf",
          fileSizeBytes: 50_000,
        }).valid,
        false,
      );
    });
  });

  describe("3. Non-Transactional Proposed Pricing & 5-Stage Progress Tracker", () => {
    it("matches ₱0 / ₱299 / ₱999 proposed monthly options with zero real payments", () => {
      assert.deepStrictEqual(
        PROPOSED_PRICING_PLANS.map((p) => p.priceMonthlyPhp),
        [0, 299, 999],
      );
      assert.strictEqual(RESERVATION_FEE, 0);
      assert.ok(PROMO_OPTIONS.every((opt) => opt.nonTransactional === true));
      assert.strictEqual(formatMoney(299), "₱299");
      assert.strictEqual(formatMoney(999), "₱999");
    });

    it("uses the 5-stage progress tracker with Demo broker review label by default", () => {
      assert.strictEqual(STAGE_ORDER.length, 5);
      assert.strictEqual(PROGRESS_STAGE_ORDER.length, 5);
      assert.strictEqual(stageIndex("INQUIRY_RECEIVED"), 0);
      assert.strictEqual(stageIndex("RECORDED_COMPLETE"), 4);
      assert.strictEqual(
        getProgressStageLabel("PARTNER_BROKER_REVIEW", false),
        "Partner broker review (Demo)",
      );
      assert.strictEqual(
        getProgressStageLabel("RECORDED_COMPLETE", false),
        "Transaction recorded as complete",
      );
    });

    it("blocks featured placement on unpublished listings", () => {
      const published = getProperty(1)!;
      assert.strictEqual(isPromotionActive({ ...published, promoted: true }), true);
      const draft = { ...published, workflowStatus: "PENDING_REVIEW" as const, promoted: true };
      assert.strictEqual(isPromotionActive(draft), false);
    });
  });

  describe("4. Session Storage, Site Visits, Inquiries & Saved Properties", () => {
    it("stores and clears client UI session cache cleanly", () => {
      const sessionUser = {
        email: "buyer@yutara.com",
        role: "USER" as const,
        name: "Juan Buyer (Demo)",
      };
      setStoredSession(sessionUser);
      assert.strictEqual(getStoredSession()?.email, "buyer@yutara.com");
      clearStoredSession();
      assert.strictEqual(getStoredSession(), null);
    });

    it("prevents self-booking and manages site-visit requests", async () => {
      await assert.rejects(
        () =>
          createBookingRequest({
            propertyId: 1,
            propertyTitle: "Lot 1",
            buyerId: "seller@yutara.com",
            buyerName: "Maria",
            buyerEmail: "seller@yutara.com",
            sellerId: "seller@yutara.com",
            sellerName: "Maria",
            message: "Self test",
          }),
        /cannot book your own property/,
      );

      const req = await createBookingRequest({
        propertyId: 1,
        propertyTitle: "Lot 1",
        buyerId: "buyer@yutara.com",
        buyerName: "Juan",
        buyerEmail: "buyer@yutara.com",
        sellerId: "seller@yutara.com",
        sellerName: "Maria",
        message: "Requesting site visit",
      });
      assert.strictEqual(req.status, "PENDING");
      const approved = await respondToBookingRequest(req.id, "APPROVED", "seller@yutara.com");
      assert.strictEqual(approved?.status, "APPROVED");
      const unauthorizedCancel = await cancelBookingRequest(req.id, "other@yutara.com");
      assert.strictEqual(unauthorizedCancel, null);
    });

    it("handles saved properties and direct inquiries", async () => {
      await saveProperty({ userId: "buyer@yutara.com", propertyId: 1 });
      assert.strictEqual(await isPropertySaved("buyer@yutara.com", 1), true);
      await unsaveProperty("buyer@yutara.com", 1);
      assert.strictEqual(await isPropertySaved("buyer@yutara.com", 1), false);

      const inq = await addInquiry({
        propertyId: 1,
        propertyTitle: "Quiet family lot",
        buyerName: "Juan",
        buyerEmail: "buyer@yutara.com",
        message: "Is this lot accessible by car?",
      });
      const updated = await replyToInquiry(inq.id, "Yes, along the barangay road.");
      assert.strictEqual(updated.find((i) => i.id === inq.id)?.status, "REPLIED");
    });
  });
});
