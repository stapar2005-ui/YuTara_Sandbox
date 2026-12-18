"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { CheckoutNav } from "@/components/CheckoutNav";
import { PaymentPortal } from "@/components/PaymentPortal";
import type { MarketplaceProperty } from "@/lib/marketplace";
import { readListingById } from "@/lib/property-store";
import { SITE_IDENTITY } from "@/lib/site-config";

export default function ReservationPage() {
  const params = useParams<{ propertyId: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<MarketplaceProperty | null | undefined>(
    undefined,
  );

  useEffect(() => {
    void readListingById(params.propertyId).then(({ listing }) => {
      setProperty(listing);
    });
  }, [params.propertyId]);

  if (property === undefined) {
    return (
      <div className="app-shell">
        <CheckoutNav />
        <main className="workspace">
          <div className="container">
            <div className="pay-loading">
              <span className="spinner" /> Loading property…
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (property === null) {
    return (
      <div className="app-shell">
        <CheckoutNav />
        <main className="workspace">
          <div className="container">
            <h1>Listing not available</h1>
            <p className="muted">
              This listing is not currently published or could not be found.
            </p>
            <Link className="button button-ghost" href="/marketplace">
              Back to marketplace
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <CheckoutNav />
      <main className="workspace">
        <div className="container reservation-shell">
          <button
            className="back-button"
            onClick={() => router.push(`/marketplace/${property.id}`)}
          >
            <ArrowLeft size={16} /> Back to property
          </button>
          <div className="eyebrow">
            <Info size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
            {SITE_IDENTITY.simulationNoPaymentNotice}
          </div>
          <h1 className="display">Online land payments are disabled</h1>
          <p className="muted" style={{ maxWidth: 680 }}>
            YuTara is a land discovery and document-review sandbox. It does not
            hold reservation fees, process payments, or offer escrow services.
          </p>
          <PaymentPortal property={property} />
        </div>
      </main>
    </div>
  );
}
