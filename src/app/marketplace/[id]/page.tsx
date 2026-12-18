"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Compass,
  ExternalLink,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { MarketplaceRouteLayout } from "@/components/MarketplaceRouteLayout";
import { GoogleLandMap } from "@/components/GoogleLandMap";
import { Modal } from "@/components/Modal";
import { LoginRequiredModal } from "@/components/LoginRequiredModal";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { buildGoogleMapsPlaceUrl } from "@/lib/google-maps";
import {
  formatMoney,
  getWorkflowStatus,
  Property,
  roadAccessLabel,
} from "@/lib/marketplace";
import { readListingById } from "@/lib/property-store";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import {
  apiReportListing,
  apiRequestSiteVisit,
  apiSendInquiry,
} from "@/lib/api-client";

function readSaved(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("yutara-saved");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function PropertyRoute() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null | undefined>(undefined);
  const [accessScope, setAccessScope] = useState<string>("public");
  const [session, setSession] = useState<DemoUser | null>(null);
  const [saved, setSaved] = useState(false);

  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [message, setMessage] = useState(
    "Hello, I am interested in this Panabo City listing and would like to ask about availability and documentation.",
  );
  const [inquiryBusy, setInquiryBusy] = useState(false);
  const [inquiryStatus, setInquiryStatus] = useState("");
  const [inquiryError, setInquiryError] = useState("");

  const [visitOpen, setVisitOpen] = useState(false);
  const [preferredDate, setPreferredDate] = useState("");
  const [visitMessage, setVisitMessage] = useState(
    "I would like to schedule a non-binding site visit to view the lot.",
  );
  const [visitBusy, setVisitBusy] = useState(false);
  const [visitStatus, setVisitStatus] = useState("");

  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState<
    | "SUSPECTED_FRAUD"
    | "OWNERSHIP_DISPUTE"
    | "INACCURATE_DETAILS"
    | "DUPLICATE_LISTING"
    | "OTHER"
  >("INACCURATE_DETAILS");
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportFeedback, setReportFeedback] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [currentSession, listingRes] = await Promise.all([
        syncServerSession(),
        readListingById(params.id),
      ]);
      if (!active) return;
      setSession(currentSession);
      setProperty(listingRes.listing);
      setAccessScope(listingRes.accessScope || "public");
      setSaved(
        listingRes.listing ? readSaved().includes(listingRes.listing.id) : false,
      );
    };
    void load();
    return () => {
      active = false;
    };
  }, [params.id]);

  if (property === undefined) {
    return (
      <MarketplaceRouteLayout session={session} pageTitle="Property details">
        <div className="workspace">
          <div className="container">
            <div className="empty-state">
              <span className="spinner" aria-label="Loading property" />
            </div>
          </div>
        </div>
      </MarketplaceRouteLayout>
    );
  }

  if (!property) {
    return (
      <MarketplaceRouteLayout session={session} pageTitle="Listing unavailable">
        <div className="workspace">
          <div className="container" style={{ maxWidth: 640 }}>
            <h1>Listing not available</h1>
            <p className="muted">
              This listing either does not exist or is currently private
              (draft, pending document review, or suspended). Only published
              listings are accessible publicly.
            </p>
            <Link className="button button-primary" href="/marketplace">
              Back to marketplace
            </Link>
          </div>
        </div>
      </MarketplaceRouteLayout>
    );
  }

  const wf = getWorkflowStatus(property);
  const isPublished = wf === "PUBLISHED";
  const owned = Boolean(
    session?.email &&
      property.sellerEmail &&
      property.sellerEmail.toLowerCase() === session.email.toLowerCase(),
  );

  function toggleSave() {
    if (!property) return;
    const current = readSaved();
    const next = current.includes(property.id)
      ? current.filter((id) => id !== property.id)
      : [...current, property.id];
    try {
      window.localStorage.setItem("yutara-saved", JSON.stringify(next));
    } catch {
      // ignore
    }
    setSaved(next.includes(property.id));
  }

  function handleOpenInquiry() {
    if (!session) {
      setLoginPromptOpen(true);
      return;
    }
    setInquiryError("");
    setInquiryOpen(true);
  }

  function handleOpenSiteVisit() {
    if (!session) {
      setLoginPromptOpen(true);
      return;
    }
    setVisitOpen(true);
  }

  async function submitInquiry() {
    if (!property) return;
    setInquiryBusy(true);
    setInquiryError("");
    const res = await apiSendInquiry(property.id, message.trim());
    setInquiryBusy(false);
    if (!res.ok) {
      setInquiryError(res.error || "Unable to send inquiry.");
      return;
    }
    setInquiryOpen(false);
    setInquiryStatus(
      res.data?.message ||
        "Inquiry sent. This expresses interest only and is not a binding contract or payment.",
    );
  }

  async function submitSiteVisit() {
    if (!property) return;
    setVisitBusy(true);
    const res = await apiRequestSiteVisit({
      propertyId: property.id,
      preferredDate: preferredDate || undefined,
      message: visitMessage.trim(),
    });
    setVisitBusy(false);
    if (!res.ok) {
      setVisitStatus(res.error || "Unable to send site-visit request.");
      setVisitOpen(false);
      return;
    }
    setVisitOpen(false);
    setVisitStatus(
      res.data?.message ||
        "Site-visit request sent. Appointments communicate interest only and do not collect funds.",
    );
  }

  async function submitReport() {
    if (!property) return;
    setReportBusy(true);
    const res = await apiReportListing({
      propertyId: property.id,
      category: reportCategory,
      details: reportDetails.trim(),
    });
    setReportBusy(false);
    if (!res.ok) {
      setReportFeedback(res.error || "Please provide more detail (at least 10 characters).");
      return;
    }
    setReportFeedback(
      res.data?.message || "Report logged for manual moderation escalation.",
    );
    setReportDetails("");
  }

  return (
    <MarketplaceRouteLayout session={session} pageTitle="Property details">
      <div className="detail-view">
        <div className="container">
          <button
            type="button"
            className="back-button"
            onClick={() => router.push("/marketplace")}
          >
            <ArrowLeft size={16} /> Back to marketplace
          </button>

          {!isPublished && (
            <div className="yt-correction-banner" style={{ marginBottom: 16 }}>
              <span>
                <strong>Private Preview ({accessScope}):</strong> This listing is
                currently <strong>{wf.replaceAll("_", " ")}</strong> and is
                hidden from public visitors.
              </span>
            </div>
          )}

          <div className="detail-grid">
            <div>
              <div
                className="detail-image"
                role="img"
                aria-label={`${property.title} in Barangay ${property.barangay}, Panabo City (illustrative demo photo)`}
                style={{
                  backgroundImage: `url(${property.image})`,
                  backgroundPosition: property.imagePosition || "center",
                }}
              />
              <p className="muted" style={{ fontSize: "0.75rem", marginTop: 6 }}>
                {property.imageLabel || "Illustrative demo photo"} · Synthetic sandbox listing
              </p>

              <div className="map-reference">
                <div className="eyebrow">Barangay Reference Map (Approximate)</div>
                <strong>
                  {property.generalAddress || `Barangay ${property.barangay}, ${property.city}`}
                </strong>
                <p>
                  <Compass size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                  Approximate barangay area — exact parcel boundaries require an official survey.
                </p>
                <div className="detail-gmap-wrap">
                  <GoogleLandMap
                    listings={[property]}
                    selectedProperty={property}
                    mode="detail"
                    height={270}
                  />
                </div>
                <small>
                  Approximate barangay pin only. Private precise parcel
                  coordinates are withheld; confirm boundaries with a licensed
                  geodetic engineer.
                </small>
                <div className="map-reference-actions">
                  <Link
                    className="map-reference-link"
                    href={`/marketplace/map?property=${property.id}`}
                  >
                    View on full map <ArrowRight size={13} />
                  </Link>
                  <a
                    className="map-reference-link"
                    href={buildGoogleMapsPlaceUrl(property.latitude, property.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open area in Google Maps <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            </div>

            <div className="detail-copy">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <StatusBadge
                  status={wf}
                  customLabel={
                    isPublished
                      ? `Document review status: Reviewed (${property.documentReviewLabel || "Demo"})`
                      : undefined
                  }
                />
                {property.promoted && isPublished && (
                  <span className="badge badge-gray">Featured Sample (Demo)</span>
                )}
              </div>

              <h1 className="display" style={{ marginTop: 12 }}>
                {property.title}
              </h1>
              <div className="property-location">
                <MapPin size={15} /> Barangay {property.barangay}, {property.city},{" "}
                {property.province}
              </div>
              <div className="detail-price">{formatMoney(property.price)}</div>
              <p className="muted" style={{ fontSize: "0.84rem", marginTop: 4 }}>
                Seller-reported asking price · Listed by {property.seller}
              </p>

              <div className="detail-specs">
                <div className="spec">
                  <span>Lot area (reported)</span>
                  <strong>{property.area.toLocaleString()} sqm</strong>
                </div>
                <div className="spec">
                  <span>Category</span>
                  <strong>{property.propertyType}</strong>
                </div>
                <div className="spec">
                  <span>Road access</span>
                  <strong>{roadAccessLabel[property.roadAccess]}</strong>
                </div>
              </div>

              {property.utilities && (
                <p className="muted" style={{ fontSize: "0.86rem", marginTop: 10 }}>
                  <strong>Utilities (seller-reported):</strong> {property.utilities}
                </p>
              )}

              <p>{property.description}</p>

              <div className="detail-actions">
                {owned ? (
                  <Link className="button button-primary" href="/?view=seller">
                    Manage in Seller Workspace
                  </Link>
                ) : (
                  isPublished && (
                    <>
                      <button
                        type="button"
                        className="button button-primary"
                        onClick={handleOpenInquiry}
                      >
                        <MessageCircle size={16} /> Contact seller
                      </button>
                      <button
                        type="button"
                        className="button button-ghost"
                        id="site-visit"
                        onClick={handleOpenSiteVisit}
                      >
                        <CalendarDays size={16} /> Request site visit
                      </button>
                    </>
                  )
                )}
                <button type="button" className="button button-ghost" onClick={toggleSave}>
                  <Heart size={16} fill={saved ? "#8B4A20" : "none"} />{" "}
                  {saved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  className="button button-ghost"
                  onClick={() => {
                    setReportFeedback("");
                    setReportOpen(true);
                  }}
                >
                  <Flag size={15} /> Report suspicious listing
                </button>
              </div>

              {inquiryStatus && (
                <p className="status-message" role="status">
                  {inquiryStatus}{" "}
                  <Link href="/transactions" className="button-link">
                    Open Progress Tracker →
                  </Link>
                </p>
              )}
              {visitStatus && (
                <p className="status-message" role="status">
                  {visitStatus}{" "}
                  <Link href="/bookings" className="button-link">
                    View Site Visits →
                  </Link>
                </p>
              )}

              <div style={{ marginTop: 22 }}>
                <DocumentDisclaimer />
              </div>

              <div className="verification-box" style={{ marginTop: 16 }}>
                <h3>Direct Connection &amp; Legal Boundaries</h3>
                <ul>
                  <li>
                    Inquiries and site-visit requests express interest only — no
                    binding contract, reservation fee, or escrow is created here.
                  </li>
                  <li>
                    YuTara does not negotiate prices, recommend offers, or hold
                    buyer funds.
                  </li>
                  <li>
                    Refer title authentication, encumbrance checks, tax
                    clearances, and deeds to Registry of Deeds / LRA, City
                    Assessor/Treasurer, BIR, and qualified licensed
                    professionals.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {loginPromptOpen && (
        <LoginRequiredModal
          nextPath={`/marketplace/${property.id}`}
          onClose={() => setLoginPromptOpen(false)}
        />
      )}

      {inquiryOpen && (
        <Modal title="Contact seller" onClose={() => setInquiryOpen(false)}>
          <p className="muted" style={{ marginTop: 0 }}>
            Send a direct inquiry about <strong>{property.title}</strong>.
            Messages communicate interest only and do not create a binding sale
            or payment.
          </p>
          {inquiryError && (
            <p className="form-error" role="alert">
              {inquiryError}
            </p>
          )}
          <label className="form-label">
            Your message
            <textarea
              className="form-input form-textarea"
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </label>
          <div className="modal-foot">
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setInquiryOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-primary"
              disabled={inquiryBusy}
              onClick={() => void submitInquiry()}
            >
              <MessageCircle size={15} />{" "}
              {inquiryBusy ? "Sending…" : "Send inquiry"}
            </button>
          </div>
        </Modal>
      )}

      {visitOpen && (
        <Modal title="Request property site visit" onClose={() => setVisitOpen(false)}>
          <p className="muted" style={{ marginTop: 0 }}>
            Request a non-binding visit for <strong>{property.title}</strong>.
            No booking fee or payment is collected.
          </p>
          <div className="form-grid">
            <label style={{ gridColumn: "1 / -1" }}>
              Preferred date (optional)
              <input
                type="date"
                className="form-input"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
              />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Note to seller
              <textarea
                className="form-input form-textarea"
                rows={3}
                value={visitMessage}
                onChange={(e) => setVisitMessage(e.target.value)}
              />
            </label>
          </div>
          <div className="modal-foot">
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setVisitOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-primary"
              disabled={visitBusy}
              onClick={() => void submitSiteVisit()}
            >
              <CalendarDays size={15} />{" "}
              {visitBusy ? "Sending…" : "Send site-visit request"}
            </button>
          </div>
        </Modal>
      )}

      {reportOpen && (
        <Modal title="Report suspicious listing" onClose={() => setReportOpen(false)}>
          <p className="muted" style={{ marginTop: 0 }}>
            Flag suspected fraud, ownership disputes, or inaccurate details for
            manual review and escalation.
          </p>
          <div className="form-grid">
            <label style={{ gridColumn: "1 / -1" }}>
              Concern category
              <select
                className="form-input"
                value={reportCategory}
                onChange={(e) =>
                  setReportCategory(e.target.value as typeof reportCategory)
                }
              >
                <option value="SUSPECTED_FRAUD">Suspected fraud / impersonation</option>
                <option value="OWNERSHIP_DISPUTE">Questionable ownership / authority claim</option>
                <option value="INACCURATE_DETAILS">Inaccurate lot size, price, or location</option>
                <option value="DUPLICATE_LISTING">Duplicate listing</option>
                <option value="OTHER">Other safety concern</option>
              </select>
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Details (min. 10 characters; do not enter personal ID numbers)
              <textarea
                className="form-input form-textarea"
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Explain what appears inconsistent or suspicious…"
              />
            </label>
          </div>
          {reportFeedback && (
            <p className="status-message" role="status" style={{ marginTop: 10 }}>
              {reportFeedback}
            </p>
          )}
          <div className="modal-foot">
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setReportOpen(false)}
            >
              Close
            </button>
            <button
              type="button"
              className="button button-danger"
              disabled={reportBusy || reportDetails.trim().length < 10}
              onClick={() => void submitReport()}
            >
              <Flag size={14} /> {reportBusy ? "Submitting…" : "Submit Report"}
            </button>
          </div>
        </Modal>
      )}
    </MarketplaceRouteLayout>
  );
}
