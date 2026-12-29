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

export type ProposedPlanId = "basic";

export interface FreeListingPillar {
  id: string;
  badge: string;
  title: string;
  summary: string;
}

/**
 * YuTara is a 100% free listing site — zero listing fees, zero paid tiers,
 * and zero commissions.
 */
export const FREE_LISTING_PILLARS: readonly FreeListingPillar[] = [
  {
    id: "zero-listing-fee",
    badge: "₱0 Listing Fee",
    title: "Free to List Every Property",
    summary:
      "Submit residential, agricultural, or commercial land in Panabo City at no cost — no posting charges and no renewal bills.",
  },
  {
    id: "zero-commission",
    badge: "0% Commission",
    title: "Direct Buyer–Seller Connection",
    summary:
      "Message sellers, compare lot details, and request non-binding site visits directly with zero brokerage cuts or platform fees.",
  },
  {
    id: "equal-visibility",
    badge: "No Paid Tiers",
    title: "Fair, Review-First Discovery",
    summary:
      "Every listing that passes pre-publication document review is shown across search and the live Panabo map without pay-to-rank tiers.",
  },
] as const;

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

export const PROPOSED_PRICING_PLANS: readonly ProposedPricingPlan[] = [
  {
    id: "basic",
    name: "Free Listing",
    priceMonthlyPhp: 0,
    priceLabel: "Free (₱0)",
    badge: "Always Free",
    audience: "All Panabo City property owners, buyers, and representatives",
    summary:
      "YuTara is a free listing site. Submit Panabo City land details and required document checklist for publication review at ₱0.",
    notes: [
      "Subject to pre-publication document completeness review.",
      "Zero listing fees, zero paid tiers, and zero percentage commissions.",
      "Direct buyer inquiry, live barangay map placement, and site-visit requests included.",
    ],
  },
] as const;

export const OFFICIAL_REFERENCES = [
  "Registry of Deeds / Land Registration Authority (LRA) for official title and encumbrance verification",
  "Panabo City Assessor's Office and City Treasurer's Office for tax declaration and real property tax clearance",
  "Bureau of Internal Revenue (BIR) for transfer tax / eCAR requirements",
  "Appropriately PRC-licensed real estate brokers, licensed geodetic engineers, and Philippine legal counsel",
] as const;
