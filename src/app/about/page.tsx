"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Compass, ShieldCheck } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { Reveal } from "@/components/Reveal";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { activeProperties } from "@/lib/marketplace";
import { SITE_IDENTITY } from "@/lib/site-config";
import { PANABO_BARANGAYS } from "@/lib/yutara-config";
import { readProperties } from "@/lib/property-store";

export default function AboutPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [publishedCount, setPublishedCount] = useState<number>(() => activeProperties.length);

  useEffect(() => {
    void syncServerSession().then(setSession);
    void readProperties().then((list) => setPublishedCount(list.length));
  }, []);

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">About YuTara</div>
              <h1>Focused on clear land discovery in Panabo City.</h1>
              <p>{SITE_IDENTITY.serviceDescription}</p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} aria-hidden="true" /> Panabo City · Davao del Norte
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <Reveal className="carto-kpi-strip">
            <div className="carto-kpi-card">
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {PANABO_BARANGAYS.length} Barangays
              </strong>
              <span>Official Panabo City filter coverage</span>
            </div>
            <div className="carto-kpi-card">
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {publishedCount} Sample Lots
              </strong>
              <span>Synthetic seeded listings currently published in Demo</span>
            </div>
            <div className="carto-kpi-card">
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>100% Free</strong>
              <span>Zero listing fees, zero paid tiers, zero commissions</span>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="carto-editorial-banner">
              <div
                className="carto-editorial-banner-bg"
                role="img"
                aria-label="Panabo City agricultural farmland"
                style={{
                  backgroundImage: 'url("/images/lots/agri-farmland.jpg")',
                }}
              />
              <div className="carto-editorial-caption">
                <div className="hero-eyebrow" style={{ marginBottom: "0.35rem" }}>
                  Early-Stage Proof-of-Concept · Panabo City
                </div>
                <h3>{SITE_IDENTITY.tagline}</h3>
                <p>
                  Structured property information, pre-publication document
                  completeness review, and direct connections with sellers or
                  qualified professionals.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={110} className="about-content-grid">
            <div>
              <h3>What YuTara Is</h3>
              <p>{SITE_IDENTITY.shortScopeNotice}</p>
              <h3 style={{ marginTop: "1.5rem" }}>Prospective Reviewer Collaboration</h3>
              <p>
                YuTara includes a clearly labeled{" "}
                <strong>simulated reviewer workspace</strong> designed for a
                proposed collaboration with qualified real estate professionals (
                {SITE_IDENTITY.proposedCollaborationLabel}). Production
                reviewer labels and broker referrals stay disabled server-side
                until written agreements, PRC broker credentials, scope rules,
                and legal review are formally confirmed.
              </p>
            </div>
            <div>
              <h3>Core Guardrails</h3>
              <ul className="carto-values-list">
                <li className="carto-value-item">
                  <Check size={16} aria-hidden="true" style={{ color: "var(--primary-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Pre-publication review gate</strong> — New or edited
                    listings stay private until required checklist records pass
                    review.
                  </span>
                </li>
                <li className="carto-value-item">
                  <Check size={16} aria-hidden="true" style={{ color: "var(--primary-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Clear legal boundaries</strong> — YuTara does not
                    negotiate prices, collect buyer funds, hold escrow, or
                    certify land titles.
                  </span>
                </li>
                <li className="carto-value-item">
                  <Check size={16} aria-hidden="true" style={{ color: "var(--primary-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Privacy by default</strong> — Real National ID and
                    biometric capture are disabled in Demo mode.
                  </span>
                </li>
                <li className="carto-value-item">
                  <Check size={16} aria-hidden="true" style={{ color: "var(--primary-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Official verification first</strong> — Buyers are
                    directed to confirm records with Registry of Deeds / LRA,
                    Panabo City Assessor/Treasurer, BIR, and PRC-licensed
                    professionals.
                  </span>
                </li>
              </ul>
            </div>
          </Reveal>

          <div style={{ marginTop: "2rem" }}>
            <Reveal delay={140}>
              <DocumentDisclaimer />
            </Reveal>
          </div>

          <div style={{ marginTop: "1.5rem", display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/marketplace" className="btn btn-primary">
              <ShieldCheck size={16} aria-hidden="true" /> Explore Sample Listings
            </Link>
            <Link href="/services" className="btn btn-ghost">
              View Services Offered
            </Link>
            <Link href="/privacy" className="btn btn-ghost">
              Read Privacy Notice
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
