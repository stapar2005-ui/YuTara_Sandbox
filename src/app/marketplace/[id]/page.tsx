"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Copy,
  FileText,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  Users,
} from "lucide-react";
import { MarketplaceRouteLayout } from "@/components/MarketplaceRouteLayout";
import { Modal } from "@/components/Modal";
import {
  formatMoney,
  getInitialProperties,
  getListingStatus,
  isActiveListing,
  Property,
  roadAccessLabel,
} from "@/lib/marketplace";
import { readProperties } from "@/lib/property-store";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";
import { addInquiry } from "@/lib/inquiries";
import { createBookingRequest } from "@/lib/booking-service";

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
  const [property, setProperty] = useState<Property | undefined>(() =>
    getInitialProperties().find((item) => item.id === Number(params.id)),
  );
  const [session, setSession] = useState<DemoUser | null>(null);
  const [saved, setSaved] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [message, setMessage] = useState(
    "Hello, I am interested in this property and would like to know more about its availability.",
  );
  const [sent, setSent] = useState(false);
  const [bookingPending, setBookingPending] = useState(false);
  const [bookingMessage, setBookingMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const currentSession = getStoredSession();
      setSession(currentSession);
      if (currentSession?.role === "ADMIN") {
        router.replace("/?view=admin#land-listings");
        return;
      }
      const props = await readProperties();
      const found = props.find((item) => item.id === Number(params.id));
      setProperty(found);
      setSession(currentSession);
      setSaved(found ? readSaved().includes(found.id) : false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [params.id, router]);

  if (!property) {
    return (
      <MarketplaceRouteLayout session={session} pageTitle="Marketplace">
        <div className="workspace">
          <div className="container">
            <h1>Property not found</h1>
            <Link className="button button-ghost" href="/marketplace/map">
              Back to marketplace
            </Link>
          </div>
        </div>
      </MarketplaceRouteLayout>
    );
  }

  const active = isActiveListing(property);
  const status = getListingStatus(property);
  const statusLabel =
    status === "OPEN_FOR_OFFERS"
      ? "Open for Offers"
      : status === "BOOKING_REQUESTED"
        ? "Booking Requested"
        : status === "RESERVED"
          ? "Reserved"
          : status === "SOLD"
            ? "Sold"
            : status === "CLOSED"
              ? "Closed"
              : "Unavailable";
  const owned = Boolean(
    session?.email && property.sellerEmail === session.email,
  );
  const coordsText = `${property.latitude.toFixed(4)}, ${property.longitude.toFixed(4)}`;

  function copyCoords() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(coordsText).catch(() => {});
    }
    setCopiedCoords(true);
    window.setTimeout(() => setCopiedCoords(false), 2000);
  }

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

  function sendInquiry() {
    if (!property) return;
    addInquiry({
      propertyId: property.id,
      propertyTitle: property.title,
      buyerName: session?.name || "YuTara buyer",
      buyerEmail: session?.email || "buyer@yutara.com",
      message: message.trim() || "I am interested in this property.",
    });
    setInquiryOpen(false);
    setSent(true);
  }

  async function requestSiteVisit() {
    if (!property) return;
    if (!session) {
      router.push(`/login?next=${encodeURIComponent(`/marketplace/${property.id}`)}`);
      return;
    }
    if (owned || bookingPending) return;

    setBookingPending(true);
    setBookingMessage("");
    try {
      await createBookingRequest({
        propertyId: property.id,
        propertyTitle: property.title,
        buyerId: session.email,
        buyerName: session.name,
        buyerEmail: session.email,
        sellerId: property.sellerEmail || "seller@yutara.com",
        sellerName: property.seller,
        message: "I would like to arrange a site visit for this property.",
      });
      setBookingMessage("Site visit request sent. You can track it in Bookings.");
    } catch (error) {
      setBookingMessage(error instanceof Error ? error.message : "Unable to send the site visit request.");
    } finally {
      setBookingPending(false);
    }
  }

  return (
    <MarketplaceRouteLayout session={session} pageTitle="Property details">
      <div className="detail-view">
        <div className="container">
          <button className="back-button" onClick={() => router.push("/marketplace")}>
            <ArrowLeft size={16} /> Back to Panabo Marketplace
          </button>
          <div className="detail-grid">
            <div>
              <div
                className="detail-image"
                role="img"
                aria-label={`${property.title} land parcel in Brgy. ${property.barangay}, ${property.city}`}
                style={{
                  backgroundImage: `url(${property.image})`,
                  backgroundPosition: property.imagePosition || "center",
                }}
              />

              <div className="map-reference">
                <div>
                  <div className="eyebrow">Location &amp; Approximate Coordinates</div>
                  <strong>
                    Brgy. {property.barangay}, {property.city}, {property.province}
                  </strong>
                  <p>Coordinates: {coordsText}</p>
                  <small>
                    Coordinates and boundaries are approximate reference points
                    and do not replace an official relocation survey.
                  </small>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={copyCoords}
                >
                  <Copy size={14} /> {copiedCoords ? "Copied!" : "Copy Coordinates"}
                </button>
              </div>

              <section className="detail-section-card">
                <div className="eyebrow">Property Description</div>
                <h2>About This Parcel</h2>
                <p>{property.description}</p>
                <p style={{ marginTop: 10 }}>
                  <strong>General Location:</strong> {property.generalAddress} &bull;{" "}
                  <strong>Road Access:</strong> {roadAccessLabel[property.roadAccess]}
                </p>
              </section>

              <section className="detail-section-card">
                <div className="eyebrow">Available Document Information</div>
                <h2>
                  <FileText size={17} style={{ verticalAlign: "-3px", marginRight: 6 }} />
                  Seller-Shared Document Notes
                </h2>
                <p>
                  This prototype organizes the key property records buyers
                  typically inspect before coordinating with licensed real estate
                  or legal professionals:
                </p>
                <ul className="detail-doc-list">
                  <li>
                    <span>Title / Ownership Reference (TCT / OCT)</span>
                    <span className="badge badge-olive">Needs Registry Check</span>
                  </li>
                  <li>
                    <span>Tax Declaration &amp; Real Property Tax Status</span>
                    <span className="badge badge-olive">Review with Assessor</span>
                  </li>
                  <li>
                    <span>Lot Plan &amp; Technical Boundary Description</span>
                    <span className="badge badge-brown-soft">Request from Seller</span>
                  </li>
                </ul>
                <p style={{ fontSize: "0.82rem", color: "var(--muted-color)" }}>
                  <Info size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                  <strong>MVP Transparency Notice:</strong> YuTara is a
                  student-developed prototype and does not perform official
                  Registry of Deeds, LRA, or government title verification.
                  Always conduct independent legal and government due diligence.
                </p>
              </section>
            </div>

            <div className="detail-copy">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <span className={`badge ${active ? "badge-green" : "badge-amber"}`}>
                  {statusLabel}
                </span>
                {property.promoted && (
                  <span className="badge badge-amber">Promoted</span>
                )}
                <span className="badge badge-brown-soft">Sample Prototype Listing</span>
              </div>

              <h1 className="detail-title">{property.title}</h1>
              <div className="property-location">
                <MapPin size={15} /> Brgy. {property.barangay}, {property.city},{" "}
                {property.province}
              </div>

              <div className="detail-price-box">
                <div className="eyebrow" style={{ marginBottom: 4 }}>Asking Price</div>
                <div className="detail-price-row">
                  <div className="detail-price">{formatMoney(property.price)}</div>
                  {property.area > 0 && (
                    <span className="detail-price-unit">
                      ₱{Math.round(property.price / property.area).toLocaleString()} / sqm
                    </span>
                  )}
                </div>
              </div>

              <div className="detail-specs">
                <div className="spec">
                  <span>Lot Area</span>
                  <strong>{property.area.toLocaleString()} sqm</strong>
                </div>
                <div className="spec">
                  <span>Property Type</span>
                  <strong>{property.type || property.propertyType}</strong>
                </div>
                <div className="spec">
                  <span>Road Access</span>
                  <strong>{roadAccessLabel[property.roadAccess]}</strong>
                </div>
              </div>

              <div className="detail-seller-box">
                <div>
                  <div className="eyebrow" style={{ marginBottom: 2 }}>Seller Information</div>
                  <strong>{property.seller}</strong>
                  <span>Prototype seller listing &bull; Brgy. {property.barangay}</span>
                </div>
                <span className="badge badge-olive">Direct Inquiry</span>
              </div>

              <div className="detail-actions">
                {owned ? (
                  <p className="status-message" style={{ gridColumn: "1 / -1" }}>
                    This is your listing. Manage it from your seller workspace.
                  </p>
                ) : (
                  active && (
                    <>
                      <Link
                        className="button button-primary"
                        href={`/reservation/${property.id}`}
                      >
                        Reserve property
                      </Link>
                      <button
                        className="button button-secondary"
                        onClick={requestSiteVisit}
                        disabled={bookingPending}
                      >
                        <CalendarDays size={16} />
                        {bookingPending ? "Sending request…" : "Request site visit"}
                      </button>
                      <button
                        className="button button-ghost"
                        onClick={() => setInquiryOpen(true)}
                      >
                        <MessageCircle size={16} /> Contact seller
                      </button>
                    </>
                  )
                )}
                <button className="button button-ghost" onClick={toggleSave}>
                  <Heart
                    size={16}
                    fill={saved ? "#8A4F32" : "none"}
                    color={saved ? "#8A4F32" : "currentColor"}
                  />{" "}
                  {saved ? "Saved Listing" : "Save Listing"}
                </button>
              </div>
              {sent && (
                <p className="status-message">
                  Your inquiry was sent to the seller (prototype demo workflow).
                </p>
              )}
              {bookingMessage && (
                <p className="status-message" role="status">
                  {bookingMessage}
                </p>
              )}

              <div className="verification-box">
                <h3>
                  <Users size={17} style={{ verticalAlign: "-3px", marginRight: 6 }} />
                  Proposed Partner-Assisted Workflow (Prototype)
                </h3>
                <ul>
                  <li>1. Buyer submits a site-visit or inquiry request through YuTara</li>
                  <li>2. Property documents are organized for licensed broker &amp; legal review</li>
                  <li>3. Proposed partner agency coordinates escrow &amp; signing milestones</li>
                  <li>4. Official transfer and registration remain with government offices</li>
                </ul>
                <p style={{ fontSize: ".76rem", marginBottom: 0 }}>
                  Proposed transaction assistance requires real-world licensed
                  partners and is simulated in this student prototype.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {inquiryOpen && (
        <Modal title="Contact seller" onClose={() => setInquiryOpen(false)}>
          <p className="muted">
            Send a message about <strong>{property.title}</strong>.
          </p>
          <label className="form-label">
            Your message
            <textarea
              className="form-input form-textarea"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </label>
          <div className="modal-foot">
            <button
              className="button button-ghost"
              onClick={() => setInquiryOpen(false)}
            >
              Cancel
            </button>
            <button className="button button-primary" onClick={sendInquiry}>
              <MessageCircle size={15} /> Send inquiry
            </button>
          </div>
        </Modal>
      )}
    </MarketplaceRouteLayout>
  );
}
