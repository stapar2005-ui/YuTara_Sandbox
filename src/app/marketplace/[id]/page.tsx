"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Compass, ExternalLink, FileText, Heart, MapPin, MessageCircle, Users } from "lucide-react";
import { MarketplaceRouteLayout } from "@/components/MarketplaceRouteLayout";
import { GoogleLandMap } from "@/components/GoogleLandMap";
import { Modal } from "@/components/Modal";
import { buildGoogleMapsPlaceUrl } from "@/lib/google-maps";
import {
  formatMoney,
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
  const [property, setProperty] = useState<Property | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState<DemoUser | null>(null);
  const [saved, setSaved] = useState(false);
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
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [params.id, router]);

  if (!loaded) {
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
  const owned = Boolean(
    session?.email && property.sellerEmail === session.email,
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
            <ArrowLeft size={16} /> Back to marketplace
          </button>
          <div className="detail-grid">
            <div>
              <div
                className="detail-image"
                style={{
                  backgroundImage: `url(${property.image})`,
                  backgroundPosition: property.imagePosition || "center",
                }}
              />
              <div className="map-reference">
                <div className="eyebrow">Live Lot Location</div>
                <strong>
                  {property.barangay}, {property.city}
                </strong>
                <p>
                  <Compass size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                  {property.latitude.toFixed(4)}° N, {property.longitude.toFixed(4)}° E
                </p>
                <div className="detail-gmap-wrap">
                  <GoogleLandMap
                    listings={[property]}
                    selectedProperty={property}
                    mode="detail"
                    height={240}
                  />
                </div>
                <small>
                  Approximate pin only. Always confirm with an official land survey.
                </small>
                <div className="map-reference-actions">
                  <Link className="map-reference-link" href={`/marketplace/map?property=${property.id}`}>
                    View on full map <ArrowRight size={13} />
                  </Link>
                  <a
                    className="map-reference-link"
                    href={buildGoogleMapsPlaceUrl(property.latitude, property.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open in Google Maps <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            </div>
            <div className="detail-copy">
              <span className="badge badge-verified">
                <Check size={12} /> YuTara verified
              </span>
              <p className="muted" style={{ fontSize: ".76rem", margin: "8px 0 0" }}>
                Reviewed for this marketplace. Always complete an official title
                check and land survey before buying.
              </p>
              <h1 className="display">{property.title}</h1>
              <div className="property-location">
                <MapPin size={15} /> {property.barangay}, {property.city}
              </div>
              <div className="detail-price">{formatMoney(property.price)}</div>
              <div className="detail-specs">
                <div className="spec">
                  <span>Land area</span>
                  <strong>{property.area.toLocaleString()} sqm</strong>
                </div>
                <div className="spec">
                  <span>Property type</span>
                  <strong>{property.propertyType}</strong>
                </div>
                <div className="spec">
                  <span>Road access</span>
                  <strong>{roadAccessLabel[property.roadAccess]}</strong>
                </div>
              </div>
              <p>{property.description}</p>
              <div className="detail-actions">
                {owned ? (
                  <p className="status-message">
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
                        className="button button-ghost"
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
                  <Heart size={16} fill={saved ? "#bc7046" : "none"} />{" "}
                  {saved ? "Saved" : "Save"}
                </button>
              </div>
              {sent && (
                <p className="status-message">
                  Your inquiry was sent to the seller.
                </p>
              )}
              {bookingMessage && (
                <p className="status-message" role="status">
                  {bookingMessage}
                </p>
              )}
              <div className="verification-box">
                <div className="doc-sheet-eyebrow">
                  <FileText size={13} /> Safe Transfer Guide
                </div>
                <h3>
                  <Users size={18} style={{ verticalAlign: "-4px", marginRight: 6 }} />
                  How transfer works
                </h3>
                <ul>
                  <li>
                    <Check size={14} /> Reserve through our partner agency
                  </li>
                  <li>
                    <Check size={14} /> Payment stays safe in escrow
                  </li>
                  <li>
                    <Check size={14} /> Agency prepares transfer papers
                  </li>
                  <li>
                    <Check size={14} /> Buyer and seller sign together
                  </li>
                  <li>
                    <Check size={14} /> Funds release and title transfers
                  </li>
                </ul>
                <p style={{ fontSize: ".74rem", marginBottom: 0 }}>
                  Always complete official legal checks before buying.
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
