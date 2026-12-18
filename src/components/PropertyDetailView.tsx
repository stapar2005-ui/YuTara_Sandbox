"use client";

import { ArrowLeft, CalendarDays, Compass, ExternalLink, Heart, MapPin, MessageCircle } from "lucide-react";
import { GoogleLandMap } from "@/components/GoogleLandMap";
import { buildGoogleMapsPlaceUrl } from "@/lib/google-maps";
import { getWorkflowStatus, money, Property, roadAccessLabel } from "@/lib/marketplace";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";

export function PropertyDetailView({
  property,
  saved,
  owned = false,
  onSave,
  onBack,
  onContact,
  onRequestBooking,
}: {
  property: Property;
  saved: boolean;
  owned?: boolean;
  onSave: () => void;
  onBack: () => void;
  onContact: () => void;
  onRequestBooking?: () => void;
}) {
  const wf = getWorkflowStatus(property);
  const isPublished = wf === "PUBLISHED";

  return (
    <div className="detail-view page">
      <div className="container">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={16} /> Back to marketplace
        </button>
        <div className="detail-grid">
          <div className="detail-gallery">
            <div
              className="detail-image"
              role="img"
              aria-label={`${property.title} in Barangay ${property.barangay}, Panabo City`}
              style={{
                backgroundImage: `url(${property.image})`,
                backgroundPosition: property.imagePosition || "center",
              }}
            />
            <div className="detail-location">
              <div className="eyebrow">Barangay Reference Map (Approximate)</div>
              <strong>
                {property.generalAddress || `Barangay ${property.barangay}, ${property.city}`}
              </strong>
              <p>
                <Compass size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                Approximate barangay reference · {property.barangay}, Panabo City
              </p>
              <div className="detail-gmap-wrap">
                <GoogleLandMap
                  listings={[property]}
                  selectedProperty={property}
                  mode="detail"
                  height={250}
                />
              </div>
              <small>
                Illustrative barangay reference only. Private exact parcel
                coordinates and boundaries must be confirmed via an official
                geodetic survey.
              </small>
              <div className="map-reference-actions">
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
            <div className="badge-row" style={{ gap: 8, flexWrap: "wrap" }}>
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
            <h1 className="detail-title">{property.title}</h1>
            <div className="property-location">
              <MapPin size={15} /> Barangay {property.barangay}, {property.city}
            </div>
            <div className="detail-price">{money(property.price)}</div>
            <div className="muted" style={{ marginTop: 4, fontSize: "0.85rem" }}>
              Seller-reported asking price · Listed by {property.seller}
            </div>

            <div className="detail-specs">
              <div className="spec">
                <span>Lot area</span>
                <strong>{property.area.toLocaleString()} sqm</strong>
              </div>
              <div className="spec">
                <span>Category</span>
                <strong>{property.type || property.propertyType}</strong>
              </div>
              <div className="spec">
                <span>Road access</span>
                <strong>{roadAccessLabel[property.roadAccess]}</strong>
              </div>
            </div>

            <p>{property.description}</p>

            <div style={{ display: "flex", gap: 9, marginTop: 20, flexWrap: "wrap" }}>
              {owned ? (
                <p className="status-message">
                  This is your listing. Manage it from your seller workspace.
                </p>
              ) : (
                isPublished && (
                  <>
                    <button type="button" className="btn btn-primary" onClick={onContact}>
                      <MessageCircle size={16} /> Contact Seller
                    </button>
                    {onRequestBooking && (
                      <button type="button" className="btn btn-ghost" onClick={onRequestBooking}>
                        <CalendarDays size={16} /> Request Site Visit
                      </button>
                    )}
                  </>
                )
              )}
              <button type="button" className="btn btn-ghost" onClick={onSave}>
                <Heart size={16} fill={saved ? "#8B4A20" : "none"} />{" "}
                {saved ? "Saved" : "Save"}
              </button>
            </div>

            <div style={{ marginTop: 22 }}>
              <DocumentDisclaimer />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
