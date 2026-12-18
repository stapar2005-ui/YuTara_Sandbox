"use client";

import Link from "next/link";
import { CalendarDays, Info, MessageCircle } from "lucide-react";
import type { Property } from "@/lib/marketplace";
import { formatMoney } from "@/lib/marketplace";
import { SITE_IDENTITY } from "@/lib/site-config";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";

/**
 * Replacement screen for legacy PaymentPortal.
 * Payment collection, down payments, booking fees, and escrow are disabled.
 */
export function PaymentPortal({
  property,
}: {
  property: Property;
}) {
  return (
    <section className="yt-policy-section" style={{ maxWidth: 760 }}>
      <div className="yt-policy-alert" style={{ marginBottom: 16 }}>
        <Info size={18} aria-hidden="true" />
        <div>
          <strong>{SITE_IDENTITY.simulationNoPaymentNotice}.</strong> YuTara
          does not collect reservation deposits, down payments, card or e-wallet
          credentials, or escrow funds for land sales.
        </div>
      </div>

      <h2 style={{ marginTop: 0 }}>{property.title}</h2>
      <p className="muted">
        Barangay {property.barangay}, {property.city} ·{" "}
        {property.area.toLocaleString()} sqm · Seller asking price:{" "}
        <strong>{formatMoney(property.price)}</strong>
      </p>

      <p>
        Instead of an online deposit or checkout, use direct buyer inquiries or
        non-binding site-visit requests from the property page, and verify
        official records directly with government offices or qualified
        professionals before exchanging funds offline.
      </p>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <Link className="button button-primary" href={`/marketplace/${property.id}`}>
          <MessageCircle size={15} /> Open Listing &amp; Contact Seller
        </Link>
        <Link className="button button-ghost" href={`/marketplace/${property.id}#site-visit`}>
          <CalendarDays size={15} /> Request Site Visit
        </Link>
      </div>

      <DocumentDisclaimer compact />
    </section>
  );
}
