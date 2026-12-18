"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, FileText, Trash2 } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { SITE_CONTACT, SITE_IDENTITY } from "@/lib/site-config";

export default function PrivacyPage() {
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
              <div className="eyebrow">Privacy Notice · Demo Sandbox</div>
              <h1>Privacy Notice</h1>
              <p>
                What this Panabo City proof-of-concept actually collects, stores,
                shares, retains, and deletes.
              </p>
            </div>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container yt-policy-container">
          <div className="yt-policy-alert">
            <Shield size={18} aria-hidden="true" />
            <div>
              <strong>Sandbox Status &amp; Legal Review Pending:</strong>{" "}
              {SITE_IDENTITY.demoBannerText} This notice describes the actual
              sandbox implementation and must be reviewed by Philippine legal
              counsel and a data privacy adviser under Republic Act No. 10173
              (Data Privacy Act of 2012) before any real user personal data or
              identity documents are collected in a pilot.
            </div>
          </div>

          <article className="yt-policy-section">
            <h2>1. What Data This Sandbox Actually Collects</h2>
            <ul>
              <li>
                <strong>Account details (demo signup):</strong> display name,
                email address, optional mobile number, and a salted scrypt
                password hash stored on the sandbox server.
              </li>
              <li>
                <strong>Session cookie:</strong> one <code>HttpOnly</code>,
                HMAC-signed cookie (<code>yutara_sid</code>) used solely to keep
                your signed-in session active and enforce server-side access
                controls.
              </li>
              <li>
                <strong>Draft listings &amp; sample placeholders:</strong>{" "}
                seller-entered property details (Panabo barangay, lot area,
                asking price, description, utilities, ownership capacity) and
                sample document filenames/metadata only.
              </li>
              <li>
                <strong>Interactions:</strong> inquiries, non-binding site-visit
                requests, 5-stage reported progress entries, suspicious listing
                reports, contact form messages, and optional willingness-to-pay
                feedback.
              </li>
            </ul>
          </article>

          <article className="yt-policy-section">
            <h2>2. What This Sandbox Does NOT Collect</h2>
            <ul>
              <li>
                <strong>No real National ID / PhilSys scans or numbers:</strong>{" "}
                real government ID capture is disabled by server-side feature
                flag in Demo mode. Do not enter PhilSys numbers or upload genuine
                ID cards or land titles here.
              </li>
              <li>
                <strong>No biometric or face-recognition data:</strong> camera
                and face-scan capture are disabled by default.
              </li>
              <li>
                <strong>No payment credentials or bank details:</strong> no
                checkout, card numbers, e-wallet credentials, or escrow funds are
                collected or processed.
              </li>
            </ul>
          </article>

          <article className="yt-policy-section">
            <h2>3. Purpose, Access &amp; Isolation</h2>
            <p>
              Data entered in Demo mode is stored only in an isolated sandbox
              data file to demonstrate discovery, pre-publication document
              review gates, role permissions, and audit trails. Public listing
              endpoints strip private document checklists, seller emails, and
              internal review notes. Draft or unpublished listings are blocked
              from public lists, maps, search results, and direct URL requests.
              No external emails, SMS alerts, or third-party payment webhooks
              are triggered in Demo mode.
            </p>
          </article>

          <article className="yt-policy-section">
            <h2>4. Retention &amp; Deletion</h2>
            <p>
              <Trash2 size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
              Sandbox records are temporary and may be reset at any time by
              administrators during evaluation. For future authorized pilots,
              private seller records will be segregated from public listing
              photos in access-controlled storage with short-lived authorized
              access, documented retention windows, and deletion upon request or
              listing withdrawal.
            </p>
          </article>

          <article className="yt-policy-section">
            <h2>5. Your Data Rights &amp; Contact</h2>
            <p>
              Under RA 10173, data subjects have rights to be informed, access,
              rectification, erasure/blocking, objection, and portability where
              applicable.{" "}
              {SITE_CONTACT.email ? (
                <>
                  Contact our privacy desk at{" "}
                  <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>.
                </>
              ) : (
                <>
                  {SITE_CONTACT.pendingNotice}{" "}
                  <Link href="/contact" className="button-link">
                    Open the Contact form
                  </Link>
                  .
                </>
              )}
            </p>
          </article>

          <article className="yt-policy-section">
            <h2>6. Limitations</h2>
            <p>
              <FileText size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
              Publishing a Privacy Notice does not by itself certify regulatory
              compliance. Formal privacy impact assessment, DPO designation, and
              counsel review remain required prior to live pilot operations.
            </p>
          </article>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
