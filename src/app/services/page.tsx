"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CalendarDays,
  Check,
  Compass,
  FileCheck2,
  Info,
  Map,
  Search,
  UserCheck,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { Reveal } from "@/components/Reveal";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { apiSubmitPricingInterest } from "@/lib/api-client";
import {
  CORE_SERVICES,
  PROPOSED_PRICING_PLANS,
  SITE_IDENTITY,
  type ProposedPlanId,
} from "@/lib/site-config";

function ServiceIcon({ id }: { id: string }) {
  switch (id) {
    case "find-properties":
      return <Search size={20} />;
    case "document-review":
      return <FileCheck2 size={20} />;
    case "site-visits":
      return <CalendarDays size={20} />;
    case "progress-tracking":
      return <Activity size={20} />;
    case "account-setup":
      return <UserCheck size={20} />;
    default:
      return <Map size={20} />;
  }
}

export default function ServicesPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<ProposedPlanId>("featured");
  const [roleType, setRoleType] = useState<"BUYER" | "SELLER" | "BROKER" | "EVALUATOR">("SELLER");
  const [willingness, setWillingness] = useState<
    "YES_AT_PROPOSED" | "YES_IF_LOWER" | "UNDECIDED" | "NO"
  >("YES_AT_PROPOSED");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackError, setFeedbackError] = useState("");

  useEffect(() => {
    void syncServerSession().then(setSession);
  }, []);

  async function handleInterestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFeedbackError("");
    setFeedbackMsg("");

    const res = await apiSubmitPricingInterest({
      planId: selectedPlan,
      roleType,
      willingnessToPay: willingness,
      note: note.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFeedbackError(res.error || "Could not record feedback.");
      return;
    }
    setFeedbackMsg(
      res.data?.message ||
        "Non-binding willingness-to-pay feedback recorded in Demo mode. No payment was collected.",
    );
    setNote("");
  }

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">Services &amp; Proposed Pricing Experiment</div>
              <h1>Tools for clear Panabo land discovery.</h1>
              <p>{SITE_IDENTITY.serviceDescription}</p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} /> 6 Core Services
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <div className="services-grid">
            {CORE_SERVICES.map((service, index) => (
              <Reveal key={service.id} delay={index * 45}>
                <div className="card" id={service.id}>
                  <div className="card-body">
                    <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                      <ServiceIcon id={service.id} />
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.summary}</p>
                    <Link href={service.href} className="button-link" style={{ fontSize: "0.875rem" }}>
                      Open {service.title.toLowerCase()} →
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <div id="pricing-experiment" className="yt-pricing-section">
            <div className="section-heading">
              <div>
                <div className="eyebrow">Proposed Pricing / Willingness-to-Pay Experiment</div>
                <h2>Non-transactional pricing preview (No charges in Demo)</h2>
                <p>
                  YuTara does not charge percentage commissions, down payments,
                  booking fees, or escrow fees. The proposed fixed software
                  options below are non-transactional and subject to legal
                  counsel review under RA 9646 before any commercial activation.
                </p>
              </div>
            </div>

            <div className="yt-pricing-grid">
              {PROPOSED_PRICING_PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={`yt-pricing-card ${selectedPlan === plan.id ? "selected" : ""}`}
                >
                  <div className="yt-pricing-head">
                    <span className="yt-pricing-badge">{plan.badge}</span>
                    <h3>{plan.name}</h3>
                    <div className="yt-pricing-amount">{plan.priceLabel}</div>
                    <p className="yt-pricing-audience">{plan.audience}</p>
                  </div>
                  <p className="yt-pricing-summary">{plan.summary}</p>
                  <ul className="yt-pricing-notes">
                    {plan.notes.map((item) => (
                      <li key={item}>
                        <Check size={14} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={`btn ${selectedPlan === plan.id ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => {
                      setSelectedPlan(plan.id);
                      document
                        .getElementById("wtp-form")
                        ?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                  >
                    {selectedPlan === plan.id ? "Selected for feedback" : "Express interest (No charge)"}
                  </button>
                </article>
              ))}
            </div>

            <div id="wtp-form" className="yt-wtp-card">
              <div className="yt-wtp-head">
                <div className="eyebrow">Optional Non-Binding Feedback</div>
                <h3>Share your willingness to pay</h3>
                <p className="muted">
                  {SITE_IDENTITY.simulationNoPaymentNotice}. Submitting this
                  form records optional validation interest only and never bills
                  you or creates a subscription.
                </p>
              </div>

              <form onSubmit={handleInterestSubmit} className="yt-wtp-form">
                <label className="form-label">
                  Proposed option
                  <select
                    className="form-input"
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value as ProposedPlanId)}
                  >
                    {PROPOSED_PRICING_PLANS.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} — {plan.priceLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-label">
                  Your perspective
                  <select
                    className="form-input"
                    value={roleType}
                    onChange={(e) =>
                      setRoleType(
                        e.target.value as "BUYER" | "SELLER" | "BROKER" | "EVALUATOR",
                      )
                    }
                  >
                    <option value="SELLER">Landowner / Seller</option>
                    <option value="BUYER">Prospective Buyer</option>
                    <option value="BROKER">Licensed Real Estate Broker</option>
                    <option value="EVALUATOR">Evaluator / Reviewer</option>
                  </select>
                </label>

                <label className="form-label">
                  Would you consider this proposed fixed rate in a future pilot?
                  <select
                    className="form-input"
                    value={willingness}
                    onChange={(e) =>
                      setWillingness(
                        e.target.value as
                          | "YES_AT_PROPOSED"
                          | "YES_IF_LOWER"
                          | "UNDECIDED"
                          | "NO",
                      )
                    }
                  >
                    <option value="YES_AT_PROPOSED">Yes, at the proposed rate</option>
                    <option value="YES_IF_LOWER">Only at a lower rate</option>
                    <option value="UNDECIDED">Undecided / need more detail</option>
                    <option value="NO">No, prefer free tier only</option>
                  </select>
                </label>

                <label className="form-label" style={{ gridColumn: "1 / -1" }}>
                  Optional comment (do not include personal IDs or payment details)
                  <textarea
                    className="form-input form-textarea"
                    rows={2}
                    maxLength={500}
                    placeholder="What software features or review transparency matter most to you?"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>

                <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? "Recording feedback…" : "Submit Interest (₱0 Charged)"}
                  </button>
                  <span className="muted" style={{ fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Info size={14} aria-hidden="true" />
                    No billing, checkout, or card input is active in Demo mode.
                  </span>
                </div>
              </form>

              {feedbackError && (
                <p className="form-error" role="alert" style={{ marginTop: 12 }}>
                  {feedbackError}
                </p>
              )}
              {feedbackMsg && (
                <p className="yt-success-banner" role="status" style={{ marginTop: 12 }}>
                  {feedbackMsg}
                </p>
              )}
            </div>
          </div>

          <div style={{ marginTop: "2rem" }}>
            <DocumentDisclaimer />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
