# YuTara – Digital Land Marketplace (Panabo City Proof-of-Concept Sandbox)

> **Yuta ba? YuTara!**  
> Find and compare land in Panabo City. Browse property details, see document review status, and connect with sellers or qualified professionals.

**Important Scope Notice:** YuTara is an early-stage proof-of-concept for Panabo City land discovery and structured pre-publication document review. It is **not** an established commercial marketplace, land registry, title-certifying authority, licensed brokerage (RA 9646), law firm, payment processor, or escrow service.

**Demo Mode Default:** Public deployments default to **Demo mode** (`DEMO_MODE=true`) using synthetic Panabo City sample listings, sample document placeholders, and simulated reviewer decisions. Real government ID/National ID capture, biometrics, live payments, and production partner-broker referrals are disabled server-side by default.

---

## 1. Tech Stack & Project Structure

- **Framework:** Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4
- **Mapping:** Leaflet (OpenStreetMap street tiles + Esri World Street / Satellite imagery) with optional Google Maps external links
- **Server Auth & Sandbox Persistence:** Next.js Route Handlers (`src/app/api/**`), Node `crypto` (`scryptSync` password hashing + HMAC-SHA256 signed `HttpOnly` session cookies), and isolated JSON sandbox store (`.yutara-sandbox-data/db.json`, or `/tmp/yutara-sandbox-data/db.json` on read-only serverless hosts like Vercel)

```text
src/
├── app/
│   ├── api/                     # Authoritative server-side route handlers
│   │   ├── auth/                # login, logout, register, session (HttpOnly cookie)
│   │   ├── listings/            # public/mine/review/admin scopes, PATCH edit, documents, review, moderate, audit
│   │   ├── inquiries/           # owner-isolated buyer-seller inquiries
│   │   ├── site-visits/         # non-binding site-visit scheduling
│   │   ├── progress/            # 5-stage reported progress tracker
│   │   ├── pricing-interest/    # non-transactional ₱0 / ₱299 / ₱999 willingness-to-pay feedback
│   │   ├── reports/             # suspicious listing reporting & escalation queue
│   │   ├── contact/             # sandbox contact form storage
│   │   ├── config/              # safe public runtime feature flags & site config
│   │   └── admin/               # admin overview, account/role management, demo reset
│   ├── agency/                  # Simulated Reviewer Workspace (Lucky Seven palette, proposed collaboration)
│   ├── marketplace/             # Listing discovery, /marketplace/map, /marketplace/[id]
│   ├── about/ services/ contact/ privacy/ terms/
│   ├── login/ register/ dashboard/ inquiries/ bookings/ transactions/ saved-lands/
│   └── reservation/[propertyId] # Replacement screen stating "Simulation — no money is processed"
├── components/                  # Reusable UI primitives (DemoBanner, SiteFooter, StatusBadge, DocumentDisclaimer, ReviewChecklist, ReviewDialog, LoginRequiredModal, SellLandView, AdminView, etc.)
└── lib/
    ├── site-config.ts           # Single source of truth for copy, disclosures, contact config, services, pricing experiment
    ├── listing-workflow.ts      # Pure authoritative state machine, 4-record checklist, publication gate, material-edit rules, 5-stage progress tracker
    ├── yutara-config.ts         # Official 40 Panabo City barangays & approximate reference coordinates
    ├── api-client.ts            # Typed client API wrapper
    └── server/                  # feature-flags.ts, session.ts, rate-limit.ts, sandbox-db.ts
```

---

## 2. Environment Setup

Copy `.env.example` to `.env.local` and configure only approved values (never commit secrets or real IDs):

```bash
cp .env.example .env.local
```

### Key Environment Variables

| Variable | Default | Purpose |
|---|---|---|
| `DEMO_MODE` | `true` | Keeps public deployment in isolated Demo mode with synthetic data. |
| `ENABLE_PILOT_MODE` | `false` | Server-side gate required before leaving Demo mode. |
| `ENABLE_REAL_ID_CAPTURE` | `false` | Keeps genuine government ID / National ID uploads disabled. |
| `ENABLE_BIOMETRIC_CAPTURE` | `false` | Keeps camera / face-recognition capture disabled. |
| `ENABLE_LIVE_PAYMENTS` | `false` | Keeps live checkout and payment processing disabled. |
| `ENABLE_LIVE_BROKER_REFERRAL` | `false` | Keeps live broker referrals disabled until authorized. |
| `ENABLE_PRODUCTION_REVIEWER` | `false` | Requires ALL 4 companion gates (`PARTNER_AGREEMENT_SIGNED`, `PRC_CREDENTIALS_VERIFIED`, `LEGAL_REVIEW_APPROVED`, `REVIEW_SCOPE_APPROVED`) to be `true` AND `DEMO_MODE=false` before reviewer labels leave `"Demo document review"`. |
| `YUTARA_SESSION_SECRET` | Demo fallback | Required (16+ random chars) outside Demo mode for HMAC cookie signing. |
| `DEMO_ACCOUNT_PASSWORD` | `12345` (Demo only) | Optional override for seeded Demo sandbox accounts (inactive when `DEMO_MODE=false`). |
| `NEXT_PUBLIC_CONTACT_EMAIL` / `_PHONE` / `_ADDRESS` | Empty | Team-confirmed public contact info. When blank, UI hides unconfirmed details and shows a pending notice. |

---

## 3. Package Scripts & Local Launch

```bash
npm install
npm run dev      # Local development server on http://localhost:3000
npm run build    # Production build check (webpack)
npm run start    # Serve built app
npm run lint     # ESLint checks
npm test         # Run automated unit, workflow security, UI consistency, and visual baseline tests
```

VS Code users can also press **F5** (uses `.vscode/launch.json` + `scripts/dev-f5.mjs`).

---

## 4. Roles & Separation of Duties

| Role | Seeded Sandbox Email (Demo Mode Only) | Scope & Server-Enforced Boundaries |
|---|---|---|
| Buyer / Seller (`USER`) | `buyer@yutara.com`, `seller@yutara.com` | Manage own listings, own inquiries, own site-visit requests, and own reported progress. Cannot approve listings, access reviewer queue, or view/edit other users' private records. |
| Assigned Reviewer (`AGENCY_OFFICER`, `AGENCY_ADMIN`, `AGENCY_PROCESSOR`) | `agency.officer@yutara.com`, `agency.admin@yutara.com` | Access `/agency` Simulated Reviewer Workspace, inspect required document checklists individually, request corrections, flag discrepancies, approve/publish only after all 4 checks pass, and suspend/reject with mandatory confirmation & audit reason. |
| Administrator (`ADMIN`) | `admin@yutara.com` | Manage accounts, roles, suspicious-listing reports, and safety suspensions in Admin Console. **Cannot** bypass the document review gate or approve unreviewed listings (account management is not a real estate qualification). |

> **Security Notes:** Public self-registration (`/register` -> `POST /api/auth/register`) ALWAYS assigns `USER` and ignores any client-supplied role. Seeded demo accounts use `DEMO_ACCOUNT_PASSWORD` (default `12345` in local Demo mode only) and are completely disabled when `DEMO_MODE=false`. Never reuse demo passwords in staging or production.

---

## 5. Listing State Machine, Document Checklist & Publication Gate

### Listing Workflow States (`src/lib/listing-workflow.ts`)
`DRAFT` → `SUBMITTED` / `PENDING_REVIEW` → `UNDER_REVIEW` ↔ `NEEDS_CORRECTION` → `APPROVED_FOR_PUBLICATION` → `PUBLISHED` (or `SUSPENDED` / `REJECTED` / `ARCHIVED`).

### Document-Level States (Separate from Listing Status)
`NOT_SUBMITTED` (`Missing`) · `SUBMITTED` · `NEEDS_REVIEW` (`Pending Review`) · `NEEDS_CORRECTION` · `REVIEWED` · `REJECTED`.

### Required 4-Record Checklist
1. **Seller identity / government-issued ID** (sample placeholder only in Demo; real PhilSys / National ID scans rejected)
2. **Proof of ownership or written authority to represent/sell**
3. **Land title (TCT/OCT or supporting title record)**
4. **Property tax declaration and clearance**

### Server-Enforced Publication Safeguards
- **Private until published:** `GET /api/listings` (public), map view, saved listings, and `GET /api/listings/[id]` return `404` for any non-`PUBLISHED` record to anonymous visitors and non-owner users.
- **No auto-approval:** Uploading files sets document status to `SUBMITTED` only — never `REVIEWED` or `PUBLISHED`.
- **Completeness gate:** `POST /api/listings/[id]/review` (`approve_for_publication` / `publish`) blocks approval (`400`) unless all 4 required records are individually `REVIEWED`, ownership declaration is confirmed, and zero open discrepancies exist.
- **Material-edit invalidation:** Editing material fields (title, category, barangay, lot area, asking price, description, ownership/authority) or uploading replacement documents on an `APPROVED_FOR_PUBLICATION` or `PUBLISHED` listing automatically invalidates approval, unpublishes it, increments the version, returns it to `PENDING_REVIEW`, and writes an audit record.
- **Immediate unpublishing:** Suspending, rejecting, or archiving a listing removes it immediately from all public endpoints (`Cache-Control: no-store`), map views, and saved listings.
- **Featured placement rule:** Proposed Featured highlighting applies only to already-`PUBLISHED` listings and never overrides document review.

---

## 6. Document Storage, Privacy & Pricing Boundaries

- **Demo fixtures:** 17 seeded published synthetic listings across official Panabo City barangays + 40 official Panabo barangays in filter lists + seeded non-published review/correction/rejected sample listings for workflow demonstration.
- **No sensitive personal data in Demo:** Real National ID / PhilSys patterns (16-digit PSN) are rejected in registration and upload validation. Public listing projections strip private document metadata, seller emails, and internal review notes.
- **Future Pilot Storage Migration Plan:** Before any real pilot collection, migrate from the local JSON sandbox store to a protected relational database (e.g., Postgres/Supabase with Row-Level Security) and segregate private seller documents in an encrypted private bucket served exclusively through short-lived server-signed URLs to authorized reviewers.
- **Proposed Pricing Experiment (`/services`):** Basic listing (`₱0`), Proposed Featured listing (`₱299/month`), Proposed Broker software access (`₱999/month`). Non-transactional willingness-to-pay feedback only; zero percentage commissions, zero escrow, zero real checkout. Legacy `/reservation/[propertyId]` displays a clear `"Simulation — no money is processed"` replacement screen.

---

## 7. Deployment Steps (Sandbox Preview Only)

1. Push your feature branch or preview build to Vercel with `DEMO_MODE=true` and all `ENABLE_*` pilot flags left `false`.
2. Set a random `YUTARA_SESSION_SECRET` in Vercel Project Environment Variables.
3. Verify `/api/config` reports `demoMode: true`, `productionReviewerEnabled: false`, `realIdCaptureEnabled: false`, and `livePaymentsEnabled: false`.
4. Do **not** switch `DEMO_MODE=false` or promote to commercial production until all items in Section 9 below are confirmed.

---

## 8. Troubleshooting Checklist

- **Port 3000 already in use:** Stop the existing process or run `npx next dev -p 3001` / `npx next start -p 3099`.
- **Draft listing returns 404 when opening `/marketplace/<id>`:** Expected behavior for anonymous or non-owner callers! Sign in as the listing owner or an assigned reviewer (`agency.officer@yutara.com`) to inspect private drafts.
- **Approve for Publication button disabled or returns 400:** Check the checklist summary in the inspection modal — all 4 required sample records must be uploaded and individually marked `Reviewed`, with zero open discrepancy flags.
- **Sandbox state cluttered after testing:** Sign in as `admin@yutara.com` → Admin Console → click **Reset Demo Data** (or delete `.yutara-sandbox-data/db.json` locally and restart).
- **Build errors on Windows:** Run `npm run build` inside `YuTara_Sandbox-main/` and ensure Node 20+ is installed.

---

## 9. Known Limitations & Items Awaiting Human / Team Confirmation

The following items are **not** automated in code and require explicit human confirmation before leaving Demo mode:

1. **Official Business Contact Details:** Team-confirmed public email, phone number, and office address (`NEXT_PUBLIC_CONTACT_*`).
2. **Legal & Privacy Review (RA 9646 & RA 10173):** Review of Privacy Notice, Terms of Use, data retention schedule, DPO designation, and fixed-fee software pricing model (`₱0 / ₱299 / ₱999`) by Philippine legal counsel.
3. **Partner Broker Agreement & PRC Credential Verification:** Written collaboration agreement with Lucky Seven (or any prospective licensed partner), PRC broker license validation, and approved reviewer scope before setting `ENABLE_PRODUCTION_REVIEWER=true`.
4. **Protected Pilot Infrastructure:** Encrypted private document storage, production Postgres/Supabase migrations with RLS, transactional email delivery, and monitoring.
5. **Field Usability & Market Validation:** Actual user testing (target 15 usability testers / 12 independent completions) and consent-based buyer/seller/broker pricing validation.
6. **Production Deployment Approval:** Explicit sign-off before publishing to any live non-demo domain.
