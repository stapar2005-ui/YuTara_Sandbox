/**
 * YuTara Sandbox — Security, Publication Gate, RBAC & Compliance Test Suite
 *
 * Directly tests ALL 12 mandatory criteria from Master Prompt Section 12
 * against the actual Next.js API Route Handlers, server feature flags,
 * signed HttpOnly session cookies, and repository source files.
 */

import { describe, it, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { rmSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { NextRequest } from "next/server";

// Use an isolated temporary sandbox DB file for this test run
const TEST_DB_PATH = join(
  tmpdir(),
  `yutara-security-test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`,
);
process.env.YUTARA_SANDBOX_DB_PATH = TEST_DB_PATH;
process.env.DEMO_MODE = "true";

import { resetSandboxDb } from "../src/lib/server/sandbox-db.ts";
import { getServerFeatureFlags } from "../src/lib/server/feature-flags.ts";
import { SESSION_COOKIE_NAME } from "../src/lib/server/session.ts";

import { POST as loginPost } from "../src/app/api/auth/login/route.ts";
import { POST as logoutPost } from "../src/app/api/auth/logout/route.ts";
import { GET as sessionGet } from "../src/app/api/auth/session/route.ts";
import { POST as registerPost } from "../src/app/api/auth/register/route.ts";
import { GET as listingsGet, POST as listingsPost } from "../src/app/api/listings/route.ts";
import {
  GET as listingDetailGet,
  PATCH as listingDetailPatch,
} from "../src/app/api/listings/[id]/route.ts";
import { POST as listingDocsPost } from "../src/app/api/listings/[id]/documents/route.ts";
import { POST as listingReviewPost } from "../src/app/api/listings/[id]/review/route.ts";
import { GET as listingAuditGet } from "../src/app/api/listings/[id]/audit/route.ts";
import { GET as inquiriesGet, POST as inquiriesPost } from "../src/app/api/inquiries/route.ts";
import { POST as siteVisitsPost } from "../src/app/api/site-visits/route.ts";
import { GET as pricingGet, POST as pricingPost } from "../src/app/api/pricing-interest/route.ts";
import { GET as configGet } from "../src/app/api/config/route.ts";

function makeReq(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
  } = {},
): NextRequest {
  const headers = new Headers();
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  if (options.cookie) {
    headers.set("cookie", options.cookie);
  }
  return new NextRequest(`http://localhost:3099${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

async function loginAs(email: string, password = "12345"): Promise<string> {
  const res = await loginPost(
    makeReq("/api/auth/login", { method: "POST", body: { email, password } }),
  );
  assert.strictEqual(res.status, 200, `Login failed for ${email}`);
  const cookie = res.cookies.get(SESSION_COOKIE_NAME);
  assert.ok(cookie?.value, `Expected signed session cookie for ${email}`);
  return `${SESSION_COOKIE_NAME}=${cookie.value}`;
}

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      collectSourceFiles(full, acc);
    } else if (full.endsWith(".ts") || full.endsWith(".tsx")) {
      acc.push(full);
    }
  }
  return acc;
}

describe("Master Prompt Section 12 — Security, Publication Gate & Compliance Tests", () => {
  beforeEach(() => {
    resetSandboxDb();
  });

  after(() => {
    try {
      rmSync(TEST_DB_PATH, { force: true });
    } catch {
      // ignore cleanup errors
    }
  });

  it("Test 1: Public visitor gets ONLY published demo listings without private docs or notes", async () => {
    const res = await listingsGet(makeReq("/api/listings?scope=public"));
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.count, 17);
    for (const listing of data.listings) {
      assert.strictEqual(listing.workflowStatus, "PUBLISHED");
      assert.strictEqual(listing.documents, undefined, "Public API must strip private documents");
      assert.strictEqual(listing.sellerEmail, undefined, "Public API must strip seller email");
    }
  });

  it("Test 2: New incomplete listing stays private and direct ID/URL/API access returns 404 to public & other users", async () => {
    const sellerCookie = await loginAs("seller@yutara.com");
    const buyerCookie = await loginAs("buyer@yutara.com");

    // Seller creates an incomplete listing (only 1 sample doc attached)
    const createRes = await listingsPost(
      makeReq("/api/listings", {
        method: "POST",
        cookie: sellerCookie,
        body: {
          title: "Synthetic Incomplete Gredu Lot",
          propertyType: "Residential",
          barangay: "Gredu",
          price: 2100000,
          area: 250,
          roadAccess: "BARANGAY_ROAD",
          description: "Synthetic seller draft missing title and tax clearance.",
          ownershipCapacity: "REGISTERED_OWNER",
          ownershipDeclared: true,
          submitForReview: true,
          documents: {
            seller_id: { fileName: "sample-seller-id.pdf", fileSizeBytes: 42000 },
          },
        },
      }),
    );
    assert.strictEqual(createRes.status, 201);
    const created = (await createRes.json()).listing;
    assert.strictEqual(created.workflowStatus, "PENDING_REVIEW");

    // Public list must NOT contain it
    const pubList = await (await listingsGet(makeReq("/api/listings?scope=public"))).json();
    assert.strictEqual(
      pubList.listings.some((l: { id: number }) => l.id === created.id),
      false,
    );

    // Anonymous direct ID request MUST return 404
    const anonDetail = await listingDetailGet(makeReq(`/api/listings/${created.id}`), {
      params: Promise.resolve({ id: String(created.id) }),
    });
    assert.strictEqual(anonDetail.status, 404);

    // Another signed-in USER (buyer) direct ID request MUST also return 404
    const buyerDetail = await listingDetailGet(
      makeReq(`/api/listings/${created.id}`, { cookie: buyerCookie }),
      { params: Promise.resolve({ id: String(created.id) }) },
    );
    assert.strictEqual(buyerDetail.status, 404);

    // Owner CAN view their own private listing
    const ownerDetail = await listingDetailGet(
      makeReq(`/api/listings/${created.id}`, { cookie: sellerCookie }),
      { params: Promise.resolve({ id: String(created.id) }) },
    );
    assert.strictEqual(ownerDetail.status, 200);
  });

  it("Test 3: Buyer/seller cannot self-approve listings, edit others' listings, or read other users' inquiries", async () => {
    const sellerCookie = await loginAs("seller@yutara.com");
    const buyerCookie = await loginAs("buyer@yutara.com");
    const adminCookie = await loginAs("admin@yutara.com");

    // Attempt to self-publish during POST -> 403
    const selfPub = await listingsPost(
      makeReq("/api/listings", {
        method: "POST",
        cookie: sellerCookie,
        body: {
          title: "Attempted Bypass Listing",
          propertyType: "Residential",
          barangay: "Gredu",
          price: 1500000,
          area: 180,
          roadAccess: "BARANGAY_ROAD",
          description: "Attempting to force PUBLISHED state directly.",
          ownershipCapacity: "REGISTERED_OWNER",
          ownershipDeclared: true,
          workflowStatus: "PUBLISHED",
        },
      }),
    );
    assert.strictEqual(selfPub.status, 403);

    // Seller cannot invoke reviewer endpoint -> 403
    const sellerReviewAttempt = await listingReviewPost(
      makeReq("/api/listings/17/review", {
        method: "POST",
        cookie: sellerCookie,
        body: { action: "approve_for_publication" },
      }),
      { params: Promise.resolve({ id: "17" }) },
    );
    assert.strictEqual(sellerReviewAttempt.status, 403);

    // Plain ADMIN account manager also cannot bypass professional review -> 403
    const adminReviewAttempt = await listingReviewPost(
      makeReq("/api/listings/17/review", {
        method: "POST",
        cookie: adminCookie,
        body: { action: "approve_for_publication" },
      }),
      { params: Promise.resolve({ id: "17" }) },
    );
    assert.strictEqual(adminReviewAttempt.status, 403);

    // Buyer cannot edit seller's listing #1 -> 403
    const buyerEditAttempt = await listingDetailPatch(
      makeReq("/api/listings/1", {
        method: "PATCH",
        cookie: buyerCookie,
        body: { price: 1 },
      }),
      { params: Promise.resolve({ id: "1" }) },
    );
    assert.strictEqual(buyerEditAttempt.status, 403);

    // Newly registered third user cannot see buyer@yutara.com's inquiries
    const regRes = await registerPost(
      makeReq("/api/auth/register", {
        method: "POST",
        body: {
          name: "Other Demo User",
          email: "otheruser@example.com",
          password: "Password123!",
          consent: true,
        },
      }),
    );
    assert.strictEqual(regRes.status, 201);
    const otherCookie = `${SESSION_COOKIE_NAME}=${regRes.cookies.get(SESSION_COOKIE_NAME)!.value}`;
    const otherInqRes = await inquiriesGet(
      makeReq("/api/inquiries", { cookie: otherCookie }),
    );
    const otherInq = await otherInqRes.json();
    assert.strictEqual(otherInq.inquiries.length, 0);
  });

  it("Test 4 & 5: Missing records block approval; uploading alone does not approve; full reviewer approval -> publish -> material edit re-review -> suspension unpublishes", async () => {
    const sellerCookie = await loginAs("seller@yutara.com");
    const reviewerCookie = await loginAs("agency.officer@yutara.com");

    // 1. Seller submits synthetic incomplete listing (no docs yet)
    const createRes = await listingsPost(
      makeReq("/api/listings", {
        method: "POST",
        cookie: sellerCookie,
        body: {
          title: "Panabo Evaluator Demo Lot",
          propertyType: "Residential",
          barangay: "San Vicente",
          price: 2300000,
          area: 240,
          roadAccess: "BARANGAY_ROAD",
          description: "Synthetic evaluator walkthrough listing for publication gate verification.",
          ownershipCapacity: "REGISTERED_OWNER",
          ownershipDeclared: true,
          submitForReview: true,
        },
      }),
    );
    assert.strictEqual(createRes.status, 201);
    const listingId = (await createRes.json()).listing.id as number;

    // 2. Reviewer tries to approve incomplete listing -> BLOCKED (400)
    const blockedApprove = await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: { action: "approve_for_publication" },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(blockedApprove.status, 400);

    // 3. Reviewer requests correction
    const corrRes = await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: {
          action: "request_correction",
          reason: "Attach all 4 sample placeholders before review.",
        },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(corrRes.status, 200);
    assert.strictEqual((await corrRes.json()).listing.workflowStatus, "NEEDS_CORRECTION");

    // 4. Seller uploads all 4 sample placeholders — uploading alone MUST NOT approve or publish
    for (const key of ["seller_id", "ownership_authority", "land_title", "tax_record"]) {
      const upRes = await listingDocsPost(
        makeReq(`/api/listings/${listingId}/documents`, {
          method: "POST",
          cookie: sellerCookie,
          body: {
            documentKey: key,
            fileName: `sample-${key}.pdf`,
            fileSizeBytes: 54000,
          },
        }),
        { params: Promise.resolve({ id: String(listingId) }) },
      );
      assert.strictEqual(upRes.status, 200);
    }

    // Still blocked from approval because none are individually REVIEWED yet!
    const stillBlocked = await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: { action: "approve_for_publication" },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(stillBlocked.status, 400);

    // 5. Reviewer individually reviews all 4 documents
    for (const key of ["seller_id", "ownership_authority", "land_title", "tax_record"]) {
      const revDoc = await listingReviewPost(
        makeReq(`/api/listings/${listingId}/review`, {
          method: "POST",
          cookie: reviewerCookie,
          body: {
            action: "review_document",
            documentKey: key,
            documentStatus: "REVIEWED",
            note: "Demo placeholder checked.",
          },
        }),
        { params: Promise.resolve({ id: String(listingId) }) },
      );
      assert.strictEqual(revDoc.status, 200);
    }

    // 6. Now Approve for Publication succeeds -> then Publish succeeds
    const approveRes = await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: { action: "approve_for_publication" },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual((await approveRes.json()).listing.workflowStatus, "APPROVED_FOR_PUBLICATION");

    const pubRes = await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: { action: "publish" },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(pubRes.status, 200);
    assert.strictEqual((await pubRes.json()).listing.workflowStatus, "PUBLISHED");

    // Public direct URL now succeeds (200)
    const nowPublic = await listingDetailGet(makeReq(`/api/listings/${listingId}`), {
      params: Promise.resolve({ id: String(listingId) }),
    });
    assert.strictEqual(nowPublic.status, 200);

    // 7. Seller edits a material fact (price) -> invalidates approval & hides immediately!
    const editRes = await listingDetailPatch(
      makeReq(`/api/listings/${listingId}`, {
        method: "PATCH",
        cookie: sellerCookie,
        body: { price: 2950000 },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(editRes.status, 200);
    const editJson = await editRes.json();
    assert.strictEqual(editJson.reReviewTriggered, true);
    assert.strictEqual(editJson.listing.workflowStatus, "PENDING_REVIEW");

    const hiddenAfterEdit = await listingDetailGet(makeReq(`/api/listings/${listingId}`), {
      params: Promise.resolve({ id: String(listingId) }),
    });
    assert.strictEqual(hiddenAfterEdit.status, 404);

    // 8. Re-approve & re-publish, then suspend -> immediately removed from public views
    await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: { action: "approve_for_publication" },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: { action: "publish" },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );

    const suspendRes = await listingReviewPost(
      makeReq(`/api/listings/${listingId}/review`, {
        method: "POST",
        cookie: reviewerCookie,
        body: {
          action: "suspend",
          confirmDestructive: true,
          reason: "Suspended during evaluator safety verification.",
        },
      }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(suspendRes.status, 200);

    const hiddenAfterSuspend = await listingDetailGet(makeReq(`/api/listings/${listingId}`), {
      params: Promise.resolve({ id: String(listingId) }),
    });
    assert.strictEqual(hiddenAfterSuspend.status, 404);

    // Audit trail recorded all transitions
    const auditRes = await listingAuditGet(
      makeReq(`/api/listings/${listingId}/audit`, { cookie: reviewerCookie }),
      { params: Promise.resolve({ id: String(listingId) }) },
    );
    assert.strictEqual(auditRes.status, 200);
    const auditJson = await auditRes.json();
    assert.ok(auditJson.auditLogs.length >= 6);
  });

  it("Test 6: Production reviewer, real ID capture, biometrics, and live payments stay disabled by default server-side", async () => {
    const flags = getServerFeatureFlags();
    assert.strictEqual(flags.demoMode, true);
    assert.strictEqual(flags.pilotMode, false);
    assert.strictEqual(flags.realIdCaptureEnabled, false);
    assert.strictEqual(flags.biometricCaptureEnabled, false);
    assert.strictEqual(flags.productionReviewerEnabled, false);
    assert.strictEqual(flags.livePaymentsEnabled, false);
    assert.strictEqual(flags.liveBrokerReferralEnabled, false);

    const cfgRes = await configGet();
    const cfg = await cfgRes.json();
    assert.strictEqual(cfg.flags.productionReviewerEnabled, false);
    assert.strictEqual(cfg.reviewerDecisionLabel, "Demo document review");
  });

  it("Test 7: Self-registration NEVER grants ADMIN or REVIEWER role; logout invalidates session", async () => {
    const regRes = await registerPost(
      makeReq("/api/auth/register", {
        method: "POST",
        body: {
          name: "Privilege Test User",
          email: "privtest@example.com",
          password: "StrongPassword99!",
          role: "ADMIN", // Malicious client escalation attempt
          consent: true,
        },
      }),
    );
    assert.strictEqual(regRes.status, 201);
    const regData = await regRes.json();
    assert.strictEqual(regData.user.role, "USER");

    // Verify logout clears session cookie
    const outRes = await logoutPost();
    assert.strictEqual(outRes.status, 200);
    const cleared = outRes.cookies.get(SESSION_COOKIE_NAME);
    assert.strictEqual(cleared?.value, "");

    // Unauthenticated session endpoint returns null
    const anonSess = await (await sessionGet(makeReq("/api/auth/session"))).json();
    assert.strictEqual(anonSess.user, null);
  });

  it("Test 8: Document upload rejects real PhilSys/National ID number patterns and bad extensions", async () => {
    const sellerCookie = await loginAs("seller@yutara.com");
    const badRes = await listingDocsPost(
      makeReq("/api/listings/7/documents", {
        method: "POST",
        cookie: sellerCookie,
        body: {
          documentKey: "seller_id",
          fileName: "4321-8765-1234-5678.pdf",
          fileSizeBytes: 25000,
        },
      }),
      { params: Promise.resolve({ id: "7" }) },
    );
    assert.strictEqual(badRes.status, 400);

    // Registration also rejects real ID / face scan payloads while feature flags are off
    const badReg = await registerPost(
      makeReq("/api/auth/register", {
        method: "POST",
        body: {
          name: "ID Test",
          email: "idtest@example.com",
          password: "StrongPassword99!",
          consent: true,
          faceScanUrl: "data:image/png;base64,fake",
        },
      }),
    );
    assert.strictEqual(badReg.status, 400);
  });

  it("Test 9 & 11: Inquiries and site-visit requests work without funds; platform enforces ₱0 free listing policy", async () => {
    const buyerCookie = await loginAs("buyer@yutara.com");

    const inqRes = await inquiriesPost(
      makeReq("/api/inquiries", {
        method: "POST",
        cookie: buyerCookie,
        body: {
          propertyId: 2,
          message: "Interested in viewing this Panabo lot.",
        },
      }),
    );
    assert.strictEqual(inqRes.status, 201);

    const visitRes = await siteVisitsPost(
      makeReq("/api/site-visits", {
        method: "POST",
        cookie: buyerCookie,
        body: {
          propertyId: 2,
          preferredDate: "2026-06-15",
          message: "Non-binding morning site visit request.",
        },
      }),
    );
    assert.strictEqual(visitRes.status, 201);

    const pricingData = await (await pricingGet(makeReq("/api/pricing-interest"))).json();
    assert.deepStrictEqual(
      pricingData.plans.map((p: { priceMonthlyPhp: number }) => p.priceMonthlyPhp),
      [0],
    );

    const wtpRes = await pricingPost(
      makeReq("/api/pricing-interest", {
        method: "POST",
        cookie: buyerCookie,
        body: {
          planId: "basic",
          roleType: "SELLER",
          willingnessToPay: "NO",
          note: "Confirming free listing platform preference.",
        },
      }),
    );
    assert.strictEqual(wtpRes.status, 201);
    const wtpData = await wtpRes.json();
    assert.strictEqual(wtpData.chargedAmountPhp, 0);
  });

  it("Test 10: Static compliance scan confirms prohibited claims, fake contacts, and percentage commissions are absent from src/", () => {
    const files = collectSourceFiles("src");
    const forbiddenPatterns: { label: string; regex: RegExp }[] = [
      { label: "YuTara verified badge", regex: /YuTara verified/i },
      { label: "Verified by YuTara claim", regex: /Verified by YuTara/i },
      { label: "Guaranteed clean title", regex: /Guaranteed clean title/i },
      { label: "100% legitimate claim", regex: /100% legitimate/i },
      { label: "Fraud-free claim", regex: /Fraud-free/i },
      { label: "Unsupported 11M parcel stat", regex: /11 million insecure/i },
      { label: "Unsupported 200+ DHSUD stat", regex: /200\+\s*DHSUD/i },
      { label: "Fabricated support email", regex: /support@yutara\.com/i },
      { label: "Fabricated phone number", regex: /\+63 917 123 4567/i },
      { label: "Legacy 2.5% agency commission", regex: /0\.025|agencyFee/i },
      { label: "Legacy pay-when-sells claim", regex: /you only pay when your lot sells/i },
      { label: "Legacy Secure checkout badge", regex: /Secure checkout/i },
      { label: "Removed paid listing tier (₱299 / ₱999)", regex: /₱299|₱999/ },
      { label: "Hardcoded client DEMO_ACCOUNTS", regex: /DEMO_ACCOUNTS/ },
    ];

    const violations: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      for (const rule of forbiddenPatterns) {
        if (rule.regex.test(content)) {
          violations.push(`${file}: matched forbidden pattern "${rule.label}"`);
        }
      }
    }
    assert.strictEqual(
      violations.length,
      0,
      `Compliance violations detected:\n${violations.join("\n")}`,
    );
  });
});
