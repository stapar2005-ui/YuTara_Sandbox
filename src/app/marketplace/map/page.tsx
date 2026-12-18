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
  X,
  ZoomIn,
} from "lucide-react";
import { MarketplaceRouteLayout } from "@/components/MarketplaceRouteLayout";
import { GoogleLandMap } from "@/components/GoogleLandMap";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { buildGoogleMapsPlaceUrl, buildGoogleMapsStreetViewUrl } from "@/lib/google-maps";
import {
  formatMoney,
  isActiveListing,
  MarketplaceProperty,
  roadAccessLabel,
} from "@/lib/marketplace";
import { readProperties, PROPERTIES_EVENT } from "@/lib/property-store";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";

type MapMarkerGroup = {
  properties: MarketplaceProperty[];
  leftPct: number;
  topPct: number;
};

type MapViewMode = "google" | "schematic";

function getMapPosition(property: MarketplaceProperty) {
  const minLat = 7.22;
  const maxLat = 7.45;
  const minLng = 125.54;
  const maxLng = 125.72;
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
  const [listings, setListings] = useState<MarketplaceProperty[]>([]);
  const [typeFilter, setTypeFilter] = useState("All types");
  const [searchQuery, setSearchQuery] = useState("");
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>("google");
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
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

  const visibleListings = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      const matchesType =
        typeFilter === "All types" || (item.type || item.propertyType) === typeFilter;
      if (!matchesType) return false;
      if (!needle) return true;
      const hay = `${item.title} ${item.barangay} ${item.generalAddress} ${item.propertyType}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [listings, typeFilter, searchQuery]);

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
              <div className="eyebrow">Panabo City · Barangay Street Map (Demo)</div>
              <h1 className="map-compact-title">Explore published sample lots by barangay</h1>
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
                    <X size={14} />
                  </button>
                )}
              </div>
              <Link className="button button-ghost map-browse-btn" href="/?view=marketplace">
                Browse list
              </Link>
            </div>
          </div>

          <div className="map-controls-bar" ref={mapSectionRef}>
            <div className="quick-pills-row" style={{ marginBottom: 0 }}>
              {["All types", "Residential", "Agricultural", "Commercial"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`quick-pill ${typeFilter === option ? "active" : ""}`}
                  onClick={() => setTypeFilter(option)}
                >
                  {option === "All types" ? `All (${visibleListings.length})` : option}
                </button>
              ))}
            </div>
            <div className="map-mode-toggle" role="tablist" aria-label="Map display mode">
              <button
                type="button"
                role="tab"
                aria-selected={mapViewMode === "google"}
                className={`map-mode-btn ${mapViewMode === "google" ? "active" : ""}`}
                onClick={() => setMapViewMode("google")}
              >
                <Globe2 size={15} />
                <span>Live Street Map</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mapViewMode === "schematic"}
                className={`map-mode-btn ${mapViewMode === "schematic" ? "active" : ""}`}
                onClick={() => setMapViewMode("schematic")}
              >
                <Grid2X2 size={15} />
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
                        <MapPin size={17} />
                        <span>
                          {isCluster
                            ? `${group.properties.length} nearby`
                            : formatMoney(markerProperty.price)}
                        </span>
                      </button>
                    );
                  })}
                  <div className="map-scale-bar" aria-hidden="true">
                    <span className="map-scale-graphic" />
                    <span>Panabo City · {visibleListings.length} published sample lots</span>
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
                <p className="muted">No published sample listings matched &ldquo;{searchQuery}&rdquo;.</p>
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
                <div className="eyebrow">Published Sample Inventory · {visibleListings.length} lots</div>
                <h2 className="display">All published Panabo lots</h2>
              </div>
            </div>
            <div className="property-grid">
              {visibleListings.map((property) => (
                <article
                  className={`property-card ${
                    selected?.id === property.id ? "property-card-selected" : ""
                  }`}
                  key={property.id}
                >
                  <div
                    className="property-image"
                    role="img"
                    aria-label={`${property.title} (illustrative demo photo)`}
                    style={{ backgroundImage: `url(${property.image})` }}
                  >
                    <div className="property-card-badges">
                      <StatusBadge status="PUBLISHED" customLabel="Demo · Doc Reviewed" />
                    </div>
                  </div>
                  <div className="property-body">
                    <div className="property-type">{property.propertyType} lot · Sample</div>
                    <h3>{property.title}</h3>
                    <div className="property-location">
                      <MapPin size={14} /> {property.generalAddress}
                    </div>
                    <div className="property-meta">
                      <span className="price">{formatMoney(property.price)}</span>
                      <span className="area">{property.area.toLocaleString()} sqm</span>
                    </div>
                    <div className="map-card-actions">
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => focusPropertyOnMap(property.id, true)}
                      >
                        <MapPin size={14} /> Focus map
                      </button>
                      <Link className="button button-primary" href={`/marketplace/${property.id}`}>
                        Details <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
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

  return (
    <aside className="map-preview map-preview-live">
      <div className="map-preview-hero">
        <div
          className="map-preview-image"
          role="img"
          aria-label={`${property.title} (illustrative demo photo)`}
          style={{ backgroundImage: `url(${property.image})` }}
        >
          <span className="map-preview-type-badge">{property.propertyType}</span>
          <span className="map-preview-verified-badge">Demo · Reviewed</span>
        </div>
      </div>
      <div className="map-preview-body">
        <div className="eyebrow">Selected sample · Barangay {property.barangay}</div>
        <h3>{property.title}</h3>
        <div className="property-location">
          <MapPin size={14} /> {property.generalAddress}
        </div>
        <div className="map-coord-row">
          <span className="map-coord-tag">
            <Compass size={12} /> Barangay reference pin
          </span>
          <button type="button" className="map-zoom-street-chip" onClick={onZoomStreet}>
            <ZoomIn size={12} /> Zoom street
          </button>
        </div>
        <div className="detail-price">{formatMoney(property.price)}</div>
        <div className="detail-specs">
          <div className="spec">
            <span>Area</span>
            <strong>{property.area.toLocaleString()} sqm</strong>
          </div>
          <div className="spec">
            <span>Category</span>
            <strong>{property.propertyType}</strong>
          </div>
          <div className="spec">
            <span>Road</span>
            <strong>{roadAccessLabel[property.roadAccess]}</strong>
          </div>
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
        <p className="map-preview-desc">{property.description}</p>
        <div className="map-preview-actions">
          <Link className="button button-primary" href={`/marketplace/${property.id}`}>
            Open details &amp; contact
          </Link>
        </div>
        <div className="map-preview-ext-row">
          <a
            className="map-external-link"
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Eye size={13} /> Area Street View
          </a>
          <a
            className="map-external-link"
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={13} /> Google Maps
          </a>
        </div>
      </div>
    </aside>
  );
}
