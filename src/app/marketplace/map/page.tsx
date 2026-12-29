"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Compass,
  ExternalLink,
  Eye,
  Globe2,
  Grid2X2,
  MapPin,
  Search,
  ShieldCheck,
  X,
  ZoomIn,
} from "lucide-react";
import { MarketplaceRouteLayout } from "@/components/MarketplaceRouteLayout";
import { GoogleLandMap } from "@/components/GoogleLandMap";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { buildGoogleMapsPlaceUrl, buildGoogleMapsStreetViewUrl } from "@/lib/google-maps";
import { PANABO_POLYGON_BOUNDS } from "@/lib/panabo-boundary";
import {
  activeProperties,
  formatMoney,
  isActiveListing,
  MarketplaceProperty,
  type RoadAccess,
} from "@/lib/marketplace";
import { readProperties, PROPERTIES_EVENT } from "@/lib/property-store";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";

const SHORT_ROAD_ACCESS: Record<RoadAccess, string> = {
  BARANGAY_ROAD: "Barangay road",
  NATIONAL_ROAD: "National road",
  PRIVATE_ROAD: "Private road",
  NONE_SPECIFIED: "Unlisted",
};

const MAP_CATEGORIES = ["All types", "Residential", "Agricultural", "Commercial"] as const;

type MapMarkerGroup = {
  properties: MarketplaceProperty[];
  leftPct: number;
  topPct: number;
};

type MapViewMode = "google" | "schematic";

function getMapPosition(property: MarketplaceProperty) {
  const minLat = PANABO_POLYGON_BOUNDS.south;
  const maxLat = PANABO_POLYGON_BOUNDS.north;
  const minLng = PANABO_POLYGON_BOUNDS.west;
  const maxLng = PANABO_POLYGON_BOUNDS.east;
  return {
    leftPct: Math.max(8, Math.min(92, ((property.longitude - minLng) / (maxLng - minLng)) * 100)),
    topPct: Math.max(8, Math.min(88, (1 - (property.latitude - minLat) / (maxLat - minLat)) * 100)),
  };
}

function groupNearbyListings(
  properties: MarketplaceProperty[],
  canvasWidth: number,
  canvasHeight: number,
): MapMarkerGroup[] {
  const positioned = properties.map((property) => ({ property, ...getMapPosition(property) }));
  const markerWidth = canvasWidth <= 560 ? 48 : 116;
  const markerHeight = canvasWidth <= 560 ? 44 : 46;
  const groups: MapMarkerGroup[] = [];
  positioned.forEach((item) => {
    const nearbyGroup = groups.find((group) => {
      const deltaX = (Math.abs(group.leftPct - item.leftPct) * canvasWidth) / 100;
      const deltaY = (Math.abs(group.topPct - item.topPct) * canvasHeight) / 100;
      return deltaX < markerWidth && deltaY < markerHeight;
    });
    if (nearbyGroup) {
      nearbyGroup.properties.push(item.property);
    } else {
      groups.push({
        properties: [item.property],
        leftPct: item.leftPct,
        topPct: item.topPct,
      });
    }
  });
  return groups;
}

function PropertyParamWatcher({ onPropertyId }: { onPropertyId: (id: number) => void }) {
  const searchParams = useSearchParams();
  const propParam = searchParams.get("property");
  useEffect(() => {
    if (!propParam) return;
    const parsed = Number(propParam);
    if (Number.isFinite(parsed) && parsed > 0) {
      onPropertyId(parsed);
    }
  }, [propParam, onPropertyId]);
  return null;
}

export default function PanaboMapPage() {
  const router = useRouter();
  const [listings, setListings] = useState<MarketplaceProperty[]>(() =>
    activeProperties.filter(isActiveListing),
  );
  const [typeFilter, setTypeFilter] = useState<string>("All types");
  const [searchQuery, setSearchQuery] = useState("");
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>("google");
  const [selectedId, setSelectedId] = useState<number | undefined>(
    () => activeProperties.filter(isActiveListing)[0]?.id,
  );
  const [streetFocusTrigger, setStreetFocusTrigger] = useState(0);
  const [session, setSession] = useState<DemoUser | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 900, height: 520 });
  const mapCanvasRef = useRef<HTMLElement>(null);
  const mapSectionRef = useRef<HTMLDivElement>(null);

  const handleParamPropertyId = useCallback((id: number) => {
    setSelectedId(id);
  }, []);

  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const updateSize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      setCanvasSize((current) =>
        current.width === width && current.height === height ? current : { width, height },
      );
    };
    const observer = new ResizeObserver(updateSize);
    observer.observe(canvas);
    updateSize();
    return () => observer.disconnect();
  }, [mapViewMode]);

  useEffect(() => {
    const sync = async () => {
      const [currentSession, publicListings] = await Promise.all([
        syncServerSession(),
        readProperties(),
      ]);
      setSession(currentSession);
      if (currentSession?.role === "ADMIN") {
        router.replace("/?view=admin#land-listings");
        return;
      }
      const next = publicListings.filter(isActiveListing);
      setListings(next);
      setSelectedId((current) =>
        current && next.some((item) => item.id === current) ? current : next[0]?.id,
      );
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener(PROPERTIES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(PROPERTIES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [router]);

  const searchMatchedListings = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) return listings;
    return listings.filter((item) => {
      const hay = `${item.title} ${item.barangay} ${item.generalAddress} ${item.propertyType}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [listings, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      "All types": searchMatchedListings.length,
      Residential: 0,
      Agricultural: 0,
      Commercial: 0,
    };
    for (const item of searchMatchedListings) {
      const kind = item.type || item.propertyType;
      if (kind in counts) counts[kind] += 1;
    }
    return counts;
  }, [searchMatchedListings]);

  const visibleListings = useMemo(() => {
    if (typeFilter === "All types") return searchMatchedListings;
    return searchMatchedListings.filter(
      (item) => (item.type || item.propertyType) === typeFilter,
    );
  }, [searchMatchedListings, typeFilter]);

  const selected = useMemo(
    () => visibleListings.find((property) => property.id === selectedId) ?? visibleListings[0],
    [visibleListings, selectedId],
  );
  const markerGroups = useMemo(
    () => groupNearbyListings(visibleListings, canvasSize.width, canvasSize.height),
    [visibleListings, canvasSize],
  );
  const selectedGroup = markerGroups.find((group) =>
    group.properties.some((property) => property.id === selected?.id),
  );

  const focusPropertyOnMap = (id: number, zoomStreet = false) => {
    setSelectedId(id);
    if (zoomStreet) {
      setMapViewMode("google");
      setStreetFocusTrigger((n) => n + 1);
    }
    mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <MarketplaceRouteLayout session={session} pageTitle="Map view">
      <Suspense fallback={null}>
        <PropertyParamWatcher onPropertyId={handleParamPropertyId} />
      </Suspense>
      <div className="map-page map-page-compact">
        <div className="container">
          <div className="map-header-compact">
            <div className="map-header-title-group">
              <div className="eyebrow">Panabo City · Municipal Boundary</div>
              <h1 className="map-compact-title">Panabo City sample land map</h1>
            </div>
            <div className="map-header-right">
              <div className="map-search-box">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search barangay, street, or lot"
                  placeholder="Search barangay, street, or lot…"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="map-search-clear"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <Link className="button button-ghost map-browse-btn" href="/?view=marketplace">
                Browse list
              </Link>
            </div>
          </div>

          <div className="map-controls-bar" ref={mapSectionRef}>
            <div
              className="quick-pills-row map-category-pills"
              role="group"
              aria-label="Filter lots by land category"
            >
              {MAP_CATEGORIES.map((option) => {
                const isActive = typeFilter === option;
                const count = categoryCounts[option] ?? 0;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={isActive}
                    className={`quick-pill map-category-pill ${isActive ? "active" : ""}`}
                    onClick={() => setTypeFilter(option)}
                  >
                    <span>{option === "All types" ? "All" : option}</span>
                    <span className="map-pill-count">{count}</span>
                  </button>
                );
              })}
            </div>
            <div className="map-mode-toggle" role="tablist" aria-label="Map display mode">
              <button
                type="button"
                role="tab"
                aria-selected={mapViewMode === "google"}
                className={`map-mode-btn ${mapViewMode === "google" ? "active" : ""}`}
                onClick={() => setMapViewMode("google")}
              >
                <Globe2 size={15} aria-hidden="true" />
                <span>Street Map</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mapViewMode === "schematic"}
                className={`map-mode-btn ${mapViewMode === "schematic" ? "active" : ""}`}
                onClick={() => setMapViewMode("schematic")}
              >
                <Grid2X2 size={15} aria-hidden="true" />
                <span>Pin Grid</span>
              </button>
            </div>
          </div>

          <div className="map-layout map-layout-live">
            <div className="map-canvas-wrap">
              {mapViewMode === "google" ? (
                <GoogleLandMap
                  listings={visibleListings}
                  selectedProperty={selected}
                  onSelectProperty={setSelectedId}
                  mode="marketplace"
                  streetFocusTrigger={streetFocusTrigger}
                />
              ) : (
                <section className="map-canvas" aria-label="Property map" ref={mapCanvasRef}>
                  <div className="map-watermark">PANABO CITY · BARANGAY PIN GRID</div>
                  <div className="map-compass" aria-hidden="true">
                    <Compass size={15} />
                    <span>N</span>
                  </div>
                  <div className="map-road road-one" />
                  <div className="map-road road-two" />
                  {markerGroups.map((group) => {
                    const selectedIndex = group.properties.findIndex(
                      (property) => property.id === selected?.id,
                    );
                    const markerProperty =
                      selectedIndex >= 0 ? group.properties[selectedIndex] : group.properties[0];
                    const isCluster = group.properties.length > 1;
                    return (
                      <button
                        type="button"
                        key={group.properties[0].id}
                        className={`map-marker ${isCluster ? "map-cluster" : ""} ${
                          selected?.id === markerProperty.id ? "selected" : ""
                        }`}
                        style={{
                          left: `${group.leftPct}%`,
                          top: `${group.topPct}%`,
                        }}
                        onClick={() => {
                          const nextIndex =
                            selectedIndex < 0 ? 0 : (selectedIndex + 1) % group.properties.length;
                          setSelectedId(group.properties[nextIndex].id);
                        }}
                        aria-label={
                          isCluster
                            ? `${group.properties.length} nearby listings. Showing ${
                                Math.max(selectedIndex, 0) + 1
                              } of ${group.properties.length}: ${markerProperty.title}.`
                            : `Select ${markerProperty.title}`
                        }
                      >
                        <MapPin size={17} aria-hidden="true" />
                        <span style={{ fontVariantNumeric: "tabular-nums" }}>
                          {isCluster
                            ? `${group.properties.length} nearby`
                            : formatMoney(markerProperty.price)}
                        </span>
                      </button>
                    );
                  })}
                  <div className="map-scale-bar" aria-hidden="true">
                    <span className="map-scale-graphic" />
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      Panabo City · {visibleListings.length} published sample lots
                    </span>
                  </div>
                </section>
              )}
              <p className={`map-disclaimer ${mapViewMode === "google" ? "map-disclaimer-static" : ""}`}>
                Approximate barangay reference anchors only. Private parcel coordinates are not exposed; confirm official boundaries with a licensed geodetic engineer.
              </p>
            </div>
            {selected ? (
              <MapPropertyPreview
                property={selected}
                nearbyListings={selectedGroup?.properties ?? [selected]}
                onSelect={setSelectedId}
                onZoomStreet={() => {
                  setMapViewMode("google");
                  setStreetFocusTrigger((n) => n + 1);
                }}
              />
            ) : (
              <aside className="map-preview map-preview-empty">
                <div className="eyebrow">No matching lots</div>
                <h3>Try another barangay or category</h3>
                <p className="muted">
                  {searchQuery.trim()
                    ? `No published sample listings matched “${searchQuery.trim()}”${typeFilter !== "All types" ? ` in ${typeFilter}` : ""}.`
                    : `No published sample ${typeFilter.toLowerCase()} listings are currently available.`}
                </p>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("All types");
                  }}
                >
                  Reset filters
                </button>
              </aside>
            )}
          </div>

          <div style={{ marginTop: 20 }}>
            <DocumentDisclaimer compact />
          </div>

          <div className="map-list">
            <div className="section-heading">
              <div>
                <div className="eyebrow" style={{ fontVariantNumeric: "tabular-nums" }}>
                  Published Sample Inventory · {visibleListings.length}{" "}
                  {visibleListings.length === 1 ? "lot" : "lots"}
                </div>
                <h2 className="display">All published Panabo lots</h2>
              </div>
            </div>
            <div className="property-grid">
              {visibleListings.map((property) => {
                const isSelected = selected?.id === property.id;
                const pricePerSqm =
                  property.area > 0 ? Math.round(property.price / property.area) : 0;
                return (
                  <article
                    className={`property-card ${
                      isSelected ? "property-card-selected" : ""
                    }`}
                    key={property.id}
                  >
                    <div
                      className="property-image"
                      role="img"
                      aria-label={`${property.title} (illustrative demo photo)`}
                      style={{
                        backgroundImage: `url(${property.image})`,
                        backgroundPosition: property.imagePosition || "center",
                      }}
                    >
                      <div className="property-card-badges">
                        <StatusBadge status="PUBLISHED" customLabel="Demo · Doc Reviewed" />
                      </div>
                    </div>
                    <div className="property-body">
                      <div className="property-type">
                        {property.propertyType} · Brgy. {property.barangay}
                      </div>
                      <h3>{property.title}</h3>
                      <div className="property-location">
                        <MapPin size={14} aria-hidden="true" /> {property.generalAddress}
                      </div>
                      <div
                        className="property-meta"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                          <span className="price">{formatMoney(property.price)}</span>
                          {pricePerSqm > 0 && (
                            <span style={{ fontSize: "0.73rem", color: "var(--muted-color)" }}>
                              ₱{pricePerSqm.toLocaleString("en-PH")} / sqm
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-end",
                            gap: 2,
                          }}
                        >
                          <span className="area">
                            {property.area.toLocaleString("en-PH")} sqm
                          </span>
                          <span style={{ fontSize: "0.73rem", color: "var(--muted-color)" }}>
                            {SHORT_ROAD_ACCESS[property.roadAccess]}
                          </span>
                        </div>
                      </div>
                      <div className="map-card-actions">
                        <button
                          type="button"
                          className="button button-ghost"
                          aria-pressed={isSelected}
                          onClick={() => focusPropertyOnMap(property.id, true)}
                        >
                          <MapPin size={14} aria-hidden="true" />{" "}
                          {isSelected ? "Focused" : "Focus map"}
                        </button>
                        <Link className="button button-primary" href={`/marketplace/${property.id}`}>
                          Details <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </MarketplaceRouteLayout>
  );
}

function MapPropertyPreview({
  property,
  nearbyListings,
  onSelect,
  onZoomStreet,
}: {
  property: MarketplaceProperty;
  nearbyListings: MarketplaceProperty[];
  onSelect: (id: number) => void;
  onZoomStreet: () => void;
}) {
  const googleMapsUrl = buildGoogleMapsPlaceUrl(property.latitude, property.longitude);
  const streetViewUrl = buildGoogleMapsStreetViewUrl(property.latitude, property.longitude);
  const pricePerSqm = property.area > 0 ? Math.round(property.price / property.area) : 0;

  return (
    <aside className="map-preview map-preview-live">
      <div className="map-preview-hero">
        <div
          className="map-preview-image"
          role="img"
          aria-label={`${property.title} (illustrative demo photo)`}
          style={{
            backgroundImage: `url(${property.image})`,
            backgroundPosition: property.imagePosition || "center",
          }}
        >
          <span className="map-preview-scrim" aria-hidden="true" />
          <span className="map-preview-type-badge">{property.propertyType}</span>
          <span className="map-preview-verified-badge">
            <ShieldCheck size={12} aria-hidden="true" /> Demo · Doc reviewed
          </span>
        </div>
      </div>
      <div className="map-preview-body">
        <div className="map-dossier-kicker">Barangay {property.barangay} · Sample Lot</div>
        <h3 className="map-dossier-title">{property.title}</h3>
        <div className="property-location map-dossier-address">
          <MapPin size={14} aria-hidden="true" />
          <span>{property.generalAddress}</span>
        </div>
        <div className="map-dossier-price-row">
          <div className="detail-price map-dossier-price">
            {formatMoney(property.price)}
          </div>
          <span className="map-coord-tag">
            <Compass size={12} aria-hidden="true" /> Barangay pin
          </span>
        </div>
        <div className="detail-specs map-dossier-metrics">
          <div className="spec map-dossier-metric">
            <span>Area</span>
            <strong>{property.area.toLocaleString("en-PH")} sqm</strong>
          </div>
          <div className="spec map-dossier-metric">
            <span>Per sqm</span>
            <strong>{pricePerSqm > 0 ? `₱${pricePerSqm.toLocaleString("en-PH")}` : "—"}</strong>
          </div>
          <div className="spec map-dossier-metric">
            <span>Road</span>
            <strong>{SHORT_ROAD_ACCESS[property.roadAccess]}</strong>
          </div>
        </div>
        <p className="map-preview-desc">{property.description}</p>
        <div className="map-preview-actions map-dossier-actions">
          <Link
            className="button button-primary map-dossier-primary-btn"
            href={`/marketplace/${property.id}`}
          >
            <span>View Full Listing</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="button button-ghost map-dossier-street-btn"
            onClick={onZoomStreet}
          >
            <ZoomIn size={14} aria-hidden="true" />
            <span>Zoom to Street</span>
          </button>
        </div>
        <div className="map-preview-ext-row">
          <a
            className="map-external-link"
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Eye size={13} aria-hidden="true" /> Area Street View
          </a>
          <a
            className="map-external-link"
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={13} aria-hidden="true" /> Google Maps
          </a>
        </div>
        {nearbyListings.length > 1 && (
          <div className="map-nearby-listings" aria-label="Nearby listings">
            <strong>{nearbyListings.length} nearby listings</strong>
            {nearbyListings.map((listing) => (
              <button
                key={listing.id}
                type="button"
                aria-pressed={listing.id === property.id}
                onClick={() => onSelect(listing.id)}
              >
                {listing.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
