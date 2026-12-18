/**
 * Centralized public messaging, disclosures, contact configuration,
 * service catalog, and non-transactional proposed pricing experiment.
 *
 * All public pages and components MUST read shared copy and contact info
 * from this file to keep disclosures truthful and consistent.
 */

export const SITE_IDENTITY = {
  brandName: "YuTara",
  tagline: "Yuta ba? YuTara!",
  serviceDescription:
    "Find and compare land in Panabo City. Browse property details, see document review status, and connect with sellers or qualified professionals.",
  shortScopeNotice:
    "Early-stage proof-of-concept for Panabo City land discovery. YuTara is not a land registry, title-certifying authority, licensed brokerage, law firm, payment processor, or escrow service.",
  demoBannerText:
    "Demo only — sample listings and simulated workflows. No real payments or official document verification.",
  documentReviewDisclaimer:
    "Document review checks submitted records for completeness and consistency. It does not certify ownership or title. Confirm official records with the appropriate government office or qualified professional before proceeding.",
  proposedCollaborationLabel:
    "Proposed collaboration — pending agreement and credential checks",
  referralUnavailableNotice:
    "Qualified professional referral not available yet",
  simulationNoPaymentNotice:
    "Simulation — no money is processed",
} as const;

export const SITE_CONTACT = {
  serviceArea: "Panabo City, Davao del Norte, Philippines",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null,
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || null,
  address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() || null,
  pendingNotice:
    "Official business email, phone number, and office address are pending team confirmation. Use the message form on this page during sandbox evaluation.",
} as const;

export interface CoreServiceItem {
  id: string;
  title: string;
  summary: string;
  href: string;
}

export const CORE_SERVICES: readonly CoreServiceItem[] = [
  {
    id: "find-properties",
    title: "Find Properties",
    summary:
      "Search and compare Panabo City land listings by barangay, category, lot area, and asking price.",
    href: "/marketplace",
  },
  {
    id: "document-review",
    title: "Document Review",
    summary:
      "Check whether submitted seller records are complete before a listing is approved for publication.",
    href: "/services#document-review",
  },
  {
    id: "site-visits",
    title: "Property Site Visits",
    summary:
      "Request non-binding site visits directly with sellers after signing in.",
    href: "/marketplace",
  },
  {
    id: "progress-tracking",
    title: "Progress Tracking",
    summary:
      "Follow reported milestones from inquiry through document review and completion notes.",
    href: "/transactions",
  },
  {
    id: "account-setup",
    title: "Account Setup",
    summary:
      "Create a buyer/seller demo account to save lots, message sellers, or draft listings.",
    href: "/register",
  },
  {
    id: "property-information",
    title: "Property Information",
    summary:
      "View seller-reported lot area, road access, utilities, barangay reference map, and review status.",
    href: "/marketplace/map",
  },
] as const;

export type ProposedPlanId = "basic" | "featured" | "broker_software";

export interface ProposedPricingPlan {
  id: ProposedPlanId;
  name: string;
  priceMonthlyPhp: number;
  priceLabel: string;
  badge: string;
  audience: string;
  summary: string;
  notes: readonly string[];
}

/**
 * Non-transactional proposed pricing / willingness-to-pay experiment.
 * No payment is collected in Demo mode; zero percentage commissions apply.
 * Commercial activation requires legal counsel review under RA 9646.
 */
export const PROPOSED_PRICING_PLANS: readonly ProposedPricingPlan[] = [
  {
    id: "basic",
    name: "Basic listing",
    priceMonthlyPhp: 0,
    priceLabel: "Free (₱0)",
    badge: "Standard",
    audience: "Property owners and authorized representatives",
    summary:
      "Submit Panabo City land details and required document checklist for publication review at no listing fee.",
    notes: [
      "Subject to pre-publication document completeness review.",
      "Zero percentage commission or sale-dependent fees.",
      "Direct buyer inquiry and site-visit requests.",
    ],
  },
  {
    id: "featured",
    name: "Featured listing",
    priceMonthlyPhp: 299,
    priceLabel: "Proposed ₱299/month",
    badge: "Proposed experiment",
    audience: "Sellers seeking optional placement on published listings",
    summary:
      "Optional visibility placement for an already-published listing. Never overrides or bypasses document review.",
    notes: [
      "Eligible only after listing is Approved for Publication and Published.",
      "Non-transactional in Demo — no payment is charged.",
      "Fixed proposed software visibility fee only; no commission.",
    ],
  },
  {
    id: "broker_software",
    name: "Broker software access",
    priceMonthlyPhp: 999,
    priceLabel: "Proposed ₱999/month",
    badge: "Proposed experiment",
    audience: "Appropriately licensed real estate professionals",
    summary:
      "Optional software workspace tools for document-review checklists, audit trails, and listing queues.",
    notes: [
      "Software access only — pending credential verification and written agreements.",
      "Non-transactional in Demo — no billing or checkout active.",
      "Subject to legal counsel review under RA 9646 prior to commercial activation.",
    ],
  },
] as const;

export const OFFICIAL_REFERENCES = [
  "Registry of Deeds / Land Registration Authority (LRA) for official title and encumbrance verification",
  "Panabo City Assessor's Office and City Treasurer's Office for tax declaration and real property tax clearance",
  "Bureau of Internal Revenue (BIR) for transfer tax / eCAR requirements",
  "Appropriately PRC-licensed real estate brokers, licensed geodetic engineers, and Philippine legal counsel",
] as const;
