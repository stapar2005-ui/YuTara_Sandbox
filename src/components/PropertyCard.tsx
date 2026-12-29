"use client";

import { ArrowRight, Heart, MapPin } from "lucide-react";
import { getWorkflowStatus, money, Property, roadAccessLabel } from "@/lib/marketplace";
import { StatusBadge } from "@/components/StatusBadge";

export function PropertyCard({
  property,
  saved,
  onSave,
  onOpen,
}: {
  property: Property;
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
  onRequestBooking?: () => void;
}) {
  const wf = getWorkflowStatus(property);
  const pricePerSqm = property.area > 0 ? Math.round(property.price / property.area) : 0;

  return (
    <article className="property-card group fade-up">
      <div
        className="property-image"
        role="img"
        aria-label={`${property.title} in Barangay ${property.barangay}, Panabo City (illustrative demo image)`}
        style={{
          backgroundImage: `url(${property.image})`,
          backgroundPosition: property.imagePosition || "center",
        }}
      >
        <div className="property-card-badges">
          <StatusBadge
            status={wf}
            customLabel={wf === "PUBLISHED" ? "Demo · Doc Reviewed" : undefined}
          />
          {property.promoted && wf === "PUBLISHED" && (
            <span className="badge badge-gray">Panabo Highlight</span>
          )}
        </div>
        <button
          type="button"
          className="save-float"
          aria-label={saved ? "Remove saved property" : "Save property"}
          onClick={onSave}
        >
          <Heart
            size={16}
            fill={saved ? "#8B4A20" : "none"}
            color={saved ? "#8B4A20" : "currentColor"}
          />
        </button>
      </div>
      <div className="property-body">
        <div className="property-type">
          {property.type || property.propertyType} lot
          {property.isSyntheticDemo !== false && " · Sample listing"}
        </div>
        <h3 className="property-title">{property.title}</h3>
        <div className="property-location">
          <MapPin size={14} aria-hidden="true" /> Barangay {property.barangay}, {property.city}
        </div>
        <div
          className="property-meta"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span className="price">{money(property.price)}</span>
            <span className="price-per-sqm" style={{ fontSize: "0.74rem", color: "var(--muted-color)" }}>
              ₱{pricePerSqm.toLocaleString()}/sqm (seller asking)
            </span>
          </div>
          <span className="area" style={{ whiteSpace: "nowrap", marginLeft: "auto" }}>
            {property.area.toLocaleString()} sqm
          </span>
        </div>
        <div className="property-road-access">
          <MapPin size={12} aria-hidden="true" />
          <span>{roadAccessLabel[property.roadAccess]}</span>
        </div>
        <button type="button" className="btn btn-ghost card-action" onClick={onOpen}>
          View property <ArrowRight size={15} />
        </button>
      </div>
    </article>
  );
}
