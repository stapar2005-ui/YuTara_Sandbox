"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Scale } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { SITE_IDENTITY } from "@/lib/site-config";

export default function TermsPage() {
  const [session, setSession] = useState<DemoUser | null>(null);

  useEffect(() => {
    void syncServerSession().then(setSession);
  }, []);

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">Terms of Use · Demo Sandbox</div>
              <h1>Terms of Use</h1>
              <p>
                Scope, non-brokerage boundaries, document review limits, and
                sandbox evaluation rules for YuTara.
              </p>
            </div>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container yt-policy-container">
          <div className="yt-policy-alert">
            <Scale size={18} aria-hidden="true" />
            <div>
              <strong>Proof-of-Concept Boundaries:</strong>{" "}
              {SITE_IDENTITY.shortScopeNotice} These draft terms are for sandbox
              evaluation and require legal counsel review before commercial or
              pilot activation.
            </div>
          </div>

          <article className="yt-policy-section">
            <h2>1. Scope of Platform</h2>
            <p>
              {SITE_IDENTITY.serviceDescription} YuTara does not negotiate land
              prices or contract terms, recommend accepting or rejecting offers,
              hold earnest money or escrow, act as a licensed real estate broker
              under Republic Act No. 9646, or certify land ownership.
            </p>
          </article>

          <article className="yt-policy-section">
            <h2>2. Document Review &amp; Publication Gate</h2>
            <p>
              Submitted listings remain private until required checklist items
              and seller authority declarations are reviewed and explicitly
              approved for publication. Material edits to an approved or
              published listing invalidate prior approval and require re-review.
              “Approved for Publication” is a platform moderation state only.
            </p>
            <DocumentDisclaimer />
          </article>

          <article className="yt-policy-section">
            <h2>3. Inquiries, Site Visits &amp; Progress Tracking</h2>
            <p>
              Inquiries and property site-visit requests communicate interest
              only; they do not create a binding sale, reservation contract, or
              payment obligation. Progress tracking milestones record reported
              or simulated steps only and do not constitute proof of ownership
              transfer, payment settlement, or legal closing.
            </p>
          </article>

          <article className="yt-policy-section">
            <h2>4. Pricing Experiment &amp; Zero Payments in Demo</h2>
            <p>
              Pricing shown on the{" "}
              <Link href="/services" className="button-link">
                Services &amp; Pricing
              </Link>{" "}
              page (Free Basic listing, Proposed ₱299/month Featured listing,
              Proposed ₱999/month Broker software access) is a non-transactional
              willingness-to-pay experiment. No money is collected in Demo mode,
              and no percentage commissions apply. Any future fee activation is
              subject to legal counsel review under RA 9646.
            </p>
          </article>

          <article className="yt-policy-section">
            <h2>5. Prohibited Sandbox Submissions &amp; Reporting</h2>
            <p>
              Do not upload real PhilSys / National ID cards, genuine government
              IDs, third-party personal data, or fraudulent ownership claims into
              this public demo sandbox. Visitors and users may report suspicious
              listings from any listing detail page for manual review and
              suspension.
            </p>
          </article>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
