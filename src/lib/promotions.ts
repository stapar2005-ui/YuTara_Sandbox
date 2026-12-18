import { apiUpdateListing } from "./api-client";
import { emitPropertiesChange } from "./property-store";

export type PromoOption = {
  id: "basic" | "featured";
  days: number;
  label: string;
  price: number;
  description: string;
  nonTransactional: true;
};

/**
 * Proposed pricing experiment options (non-transactional in Demo mode).
 * Zero payment is charged. Featured placement applies ONLY to already-published
 * listings and never overrides document review.
 */
export const PROMO_OPTIONS: PromoOption[] = [
  {
    id: "basic",
    days: 0,
    label: "Basic listing — Free (₱0)",
    price: 0,
    description: "Standard listing placement after document review approval.",
    nonTransactional: true,
  },
  {
    id: "featured",
    days: 30,
    label: "Featured listing — Proposed ₱299/month (Demo preview)",
    price: 299,
    description:
      "Optional visibility highlight for eligible published listings. No charge in Demo.",
    nonTransactional: true,
  },
];

/**
 * Toggle demo featured placement on an owner's already-published listing.
 * Server rejects non-published listings and charges ₱0.
 */
export async function toggleDemoFeaturedListing(
  id: number,
  promoted: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiUpdateListing(id, { promoted });
  if (res.ok) {
    emitPropertiesChange();
    return { ok: true };
  }
  return { ok: false, error: res.error };
}

export function promotionEndLabel(iso?: string): string {
  if (!iso) return "Demo preview (no charge)";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Demo preview (no charge)";
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
