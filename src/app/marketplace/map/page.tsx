"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Compass, ExternalLink, Globe2, Grid2X2, MapPin } from "lucide-react";
import { MarketplaceRouteLayout } from "@/components/MarketplaceRouteLayout";
import { GoogleLandMap } from "@/components/GoogleLandMap";
import { buildGoogleMapsPlaceUrl } from "@/lib/google-maps";
import {
  formatMoney,
  isActiveListing,
  MarketplaceProperty,
  roadAccessLabel,
} from "@/lib/marketplace";
import { readProperties, PROPERTIES_EVENT } from "@/lib/property-store";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

type MapMarkerGroup = {
  properties: MarketplaceProperty[];
  leftPct: number;
  topPct: number;
};

type MapViewMode = "google" | "schematic";

function getMapPosition(property: MarketplaceProperty) {
  const minLat = 7.25;
  const maxLat = 7.36;
  const minLng = 125.62;
  const maxLng = 125.75;
  return {
    leftPct: Math.max(10, Math.min(85, ((property.longitude - minLng) / (maxLng - minLng)) * 100)),
    topPct: Math.max(10, Math.min(80, (1 - (property.latitude - minLat) / (maxLat - minLat)) * 100)),
  };
}

function groupNearbyListings(
  properties: MarketplaceProperty[],
  canvasWidth: number,
  canvasHeight: number,
): MapMarkerGroup[] {
  const positioned = properties.map((property) => ({ property, ...getMapPosition(property) }));
  // Group pins whose labels would touch at the current viewport size.
  const markerWidth = canvasWidth <= 560 ? 48 : 116;
  const markerHeight = canvasWidth <= 560 ? 44 : 46;
  const groups: MapMarkerGroup[] = [];
  positioned.forEach((item) => {
    const nearbyGroup = groups.find((group) => {
      const deltaX = Math.abs(group.leftPct - item.leftPct) * canvasWidth / 100;
      const deltaY = Math.abs(group.topPct - item.topPct) * canvasHeight / 100;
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

export default function VerifiedMapPage() {
  const router = useRouter();
  const [listings, setListings] = useState<MarketplaceProperty[]>([]);
  const [typeFilter, setTypeFilter] = useState("All types");
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>("google");
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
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
      setCanvasSize((current) => current.width === width && current.height === height ? current : { width, height });
    };
    const observer = new ResizeObserver(updateSize);
    observer.observe(canvas);
    updateSize();
    return () => observer.disconnect();
  }, [mapViewMode]);

  useEffect(() => {
    const sync = async () => {
      const currentSession = getStoredSession();
      setSession(currentSession);
      if (currentSession?.role === "ADMIN") {
        router.replace("/?view=admin#land-listings");
        return;
      }
      const next = (await readProperties()).filter(isActiveListing);
      setListings(next);
      setSelectedId((current) => current ?? next[0]?.id);
      setSession(currentSession);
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

  const visibleListings = useMemo(
    () =>
      typeFilter === "All types"
        ? listings
        : listings.filter((item) => (item.type || item.propertyType) === typeFilter),
    [listings, typeFilter],
  );
  const selected = useMemo(
    () => visibleListings.find((property) => property.id === selectedId) ?? visibleListings[0],
    [visibleListings, selectedId],
  );
  const markerGroups = useMemo(
    () => groupNearbyListings(visibleListings, canvasSize.width, canvasSize.height),
    [visibleListings, canvasSize],
  );
  const selectedGroup = markerGroups.find((group) => group.properties.some((property) => property.id === selected?.id));

  const focusPropertyOnMap = (id: number) => {
    setSelectedId(id);
    mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <MarketplaceRouteLayout session={session} pageTitle="Map view">
      <Suspense fallback={null}>
        <PropertyParamWatcher onPropertyId={handleParamPropertyId} />
      </Suspense>
      <div className="map-page">
        <div className="container">
          <div className="map-heading">
            <div>
              <div className="eyebrow">Live Land Map</div>
              <h1 className="display">Explore Panabo lots live.</h1>
              <p className="muted">
                Pan and zoom live satellite imagery, inspect lot prices, or jump straight into Google Maps and Street View.
              </p>
            </div>
            <Link className="button button-ghost" href="/?view=marketplace">
              Browse lots
            </Link>
          </div>

          <div className="map-controls-bar" ref={mapSectionRef}>
            <div className="quick-pills-row" style={{ marginBottom: 0 }}>
              {["All types", "Residential", "Agricultural", "Commercial", "Industrial"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`quick-pill ${typeFilter === option ? "active" : ""}`}
                  onClick={() => setTypeFilter(option)}
                >
                  {option === "All types" ? `All (${listings.length})` : option}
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
                <span>Live Map</span>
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

          <div className="map-layout">
            <div className="map-canvas-wrap">
              {mapViewMode === "google" ? (
                <GoogleLandMap
                  listings={visibleListings}
                  selectedProperty={selected}
                  onSelectProperty={setSelectedId}
                  mode="marketplace"
                />
              ) : (
                <section className="map-canvas" aria-label="Property map" ref={mapCanvasRef}>
                  <div className="map-watermark">PANABO CITY · LAND MAP</div>
                  <div className="map-compass" aria-hidden="true">
                    <Compass size={15} />
                    <span>N</span>
                  </div>
                  <div className="map-road road-one" />
                  <div className="map-road road-two" />
                  {markerGroups.map((group) => {
                    const selectedIndex = group.properties.findIndex((property) => property.id === selected?.id);
                    const markerProperty = selectedIndex >= 0 ? group.properties[selectedIndex] : group.properties[0];
                    const isCluster = group.properties.length > 1;
                    return (
                      <button
                        key={group.properties[0].id}
                        className={`map-marker ${isCluster ? "map-cluster" : ""} ${selected?.id === markerProperty.id ? "selected" : ""}`}
                        style={{
                          left: `${group.leftPct}%`,
                          top: `${group.topPct}%`,
                        }}
                        onClick={() => {
                          const nextIndex = selectedIndex < 0 ? 0 : (selectedIndex + 1) % group.properties.length;
                          setSelectedId(group.properties[nextIndex].id);
                        }}
                        aria-label={isCluster
                          ? `${group.properties.length} nearby listings. Showing ${Math.max(selectedIndex, 0) + 1} of ${group.properties.length}: ${markerProperty.title}. Click to cycle.`
                          : `Select ${markerProperty.title}`}
                        title={isCluster ? `${group.properties.length} nearby listings — click to cycle` : markerProperty.title}
                      >
                        <MapPin size={17} />
                        <span>{isCluster ? `${group.properties.length} nearby` : formatMoney(markerProperty.price)}</span>
                      </button>
                    );
                  })}
                  <div className="map-scale-bar" aria-hidden="true">
                    <span className="map-scale-graphic" />
                    <span>2 km</span>
                    <span>·</span>
                    <span>7.25°–7.36° N · 125.62°–125.75° E</span>
                    <span>·</span>
                    <span>{visibleListings.length} active</span>
                  </div>
                </section>
              )}
              <p className={`map-disclaimer ${mapViewMode === "google" ? "map-disclaimer-static" : ""}`}>
                Pins show approximate locations. Always confirm with an official land survey.
              </p>
            </div>
            {selected && <MapPropertyPreview
              property={selected}
              nearbyListings={selectedGroup?.properties ?? [selected]}
              onSelect={setSelectedId}
            />}
          </div>

          <div className="map-list">
            <div className="section-heading">
              <div>
                <div className="eyebrow">Open for Offers</div>
                <h2 className="display">All Panabo lots</h2>
              </div>
            </div>
            <div className="property-grid">
              {visibleListings.map((property) => (
                <article
                  className={`property-card ${selected?.id === property.id ? "property-card-selected" : ""}`}
                  key={property.id}
                >
                  <div className="property-image" style={{ backgroundImage: `url(${property.image})` }}>
                    <span className="badge badge-verified"><Check size={12} /> YuTara verified</span>
                  </div>
                  <div className="property-body">
                    <div className="property-type">{property.propertyType} lot</div>
                    <h3>{property.title}</h3>
                    <div className="property-location"><MapPin size={14} /> {property.barangay}, Panabo City</div>
                    <div className="property-meta"><span className="price">{formatMoney(property.price)}</span><span className="area">{property.area.toLocaleString()} sqm</span></div>
                    <div className="map-card-actions">
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => focusPropertyOnMap(property.id)}
                      >
                        <MapPin size={14} /> Show on map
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
}: {
  property: MarketplaceProperty;
  nearbyListings: MarketplaceProperty[];
  onSelect: (id: number) => void;
}) {
  const googleMapsUrl = buildGoogleMapsPlaceUrl(property.latitude, property.longitude);

  return (
    <aside className="map-preview">
      <div className="eyebrow">Selected property</div>
      <div className="map-preview-image" style={{ backgroundImage: `url(${property.image})` }} />
      <h3>{property.title}</h3>
      <div className="property-location"><MapPin size={15} /> {property.barangay}, Panabo City</div>
      <div className="map-coord-tag">
        <Compass size={12} /> {property.latitude.toFixed(4)}° N, {property.longitude.toFixed(4)}° E
      </div>
      <div className="detail-price">{formatMoney(property.price)}</div>
      <div className="detail-specs">
        <div className="spec"><span>Area</span><strong>{property.area.toLocaleString()} sqm</strong></div>
        <div className="spec"><span>Type</span><strong>{property.propertyType}</strong></div>
        <div className="spec"><span>Road</span><strong>{roadAccessLabel[property.roadAccess]}</strong></div>
      </div>
      {nearbyListings.length > 1 && <div className="map-nearby-listings" aria-label="Nearby listings">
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
      </div>}
      <p>{property.description}</p>
      <div className="map-preview-actions">
        <Link className="button button-primary" href={`/marketplace/${property.id}`}>Open details</Link>
        <Link className="button button-ghost" href={`/reservation/${property.id}`}>Reserve</Link>
      </div>
      <a
        className="map-external-link"
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Open in Google Maps <ExternalLink size={13} />
      </a>
    </aside>
  );
}
