"use client";

import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import {
  Compass,
  Crosshair,
  ExternalLink,
  Eye,
  Layers,
  Maximize2,
  Navigation,
} from "lucide-react";
import type { MarketplaceProperty } from "@/lib/marketplace";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsStreetViewUrl,
  clusterPropertiesByDistance,
  computeCoordinateBounds,
  DEFAULT_MAP_ZOOM,
  DETAIL_MAP_ZOOM,
  formatCompactPrice,
  getGoogleMapsApiKey,
  GoogleMapsListener,
  GoogleMapsMapInstance,
  GoogleMapsNamespace,
  GoogleMapsOverlayViewInstance,
  GoogleMapsPolygonInstance,
  GoogleMapTypeId,
  hasGoogleMapsAuthFailed,
  isValidCoordinate,
  LIVE_TILE_LAYERS,
  loadGoogleMapsApi,
  PANABO_CENTER,
  subscribeGoogleMapsAuthFailure,
} from "@/lib/google-maps";

type MapEngine = "google-js" | "leaflet";

interface GoogleLandMapProps {
  listings: MarketplaceProperty[];
  selectedProperty?: MarketplaceProperty;
  onSelectProperty?: (id: number) => void;
  mode?: "marketplace" | "detail";
  height?: number;
}

export function GoogleLandMap({
  listings,
  selectedProperty,
  onSelectProperty,
  mode = "marketplace",
  height,
}: GoogleLandMapProps) {
  const apiKey = getGoogleMapsApiKey();
  const [engine, setEngine] = useState<MapEngine>(() =>
    apiKey && !hasGoogleMapsAuthFailed() ? "google-js" : "leaflet",
  );
  const [ready, setReady] = useState(false);
  const [mapType, setMapType] = useState<GoogleMapTypeId>("hybrid");
  const [zoom, setZoom] = useState<number>(mode === "detail" ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM);
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string>("");

  // Shared refs
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectProperty);

  // Google Maps JS API refs
  const gmapsNsRef = useRef<GoogleMapsNamespace | null>(null);
  const gmapInstanceRef = useRef<GoogleMapsMapInstance | null>(null);
  const gmapOverlaysRef = useRef<GoogleMapsOverlayViewInstance[]>([]);
  const gmapPolygonsRef = useRef<GoogleMapsPolygonInstance[]>([]);
  const gmapZoomListenerRef = useRef<GoogleMapsListener | null>(null);

  // Leaflet live map refs
  const leafletNsRef = useRef<typeof LeafletNS | null>(null);
  const leafletMapRef = useRef<LeafletNS.Map | null>(null);
  const leafletTileGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletMarkerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletPolygonGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletGpsMarkerRef = useRef<LeafletNS.CircleMarker | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectProperty;
  }, [onSelectProperty]);

  const validListings = useMemo(
    () => listings.filter((item) => isValidCoordinate(item.latitude, item.longitude)),
    [listings],
  );

  const focusTarget = useMemo(() => {
    if (
      selectedProperty &&
      isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)
    ) {
      return {
        lat: selectedProperty.latitude,
        lng: selectedProperty.longitude,
        title: selectedProperty.title,
      };
    }
    const bounds = computeCoordinateBounds(
      validListings.map((p) => ({ lat: p.latitude, lng: p.longitude })),
    );
    if (bounds) {
      return {
        lat: bounds.center.lat,
        lng: bounds.center.lng,
        title: "Panabo City, Davao del Norte",
      };
    }
    return {
      lat: PANABO_CENTER.lat,
      lng: PANABO_CENTER.lng,
      title: "Panabo City, Davao del Norte",
    };
  }, [selectedProperty, validListings]);

  // Subscribe to Google Maps auth failures -> seamlessly switch to live Leaflet map
  useEffect(() => {
    return subscribeGoogleMapsAuthFailure(() => {
      setReady(false);
      setEngine("leaflet");
    });
  }, []);

  // =========================================================================
  // ENGINE A: Google Maps JavaScript API (when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set)
  // =========================================================================
  useEffect(() => {
    if (engine !== "google-js" || !apiKey) return;
    let cancelled = false;

    loadGoogleMapsApi(apiKey)
      .then((gmaps) => {
        if (cancelled || !containerRef.current) return;
        gmapsNsRef.current = gmaps;

        const map = new gmaps.Map(containerRef.current, {
          center: { lat: focusTarget.lat, lng: focusTarget.lng },
          zoom: mode === "detail" ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM,
          mapTypeId: mapType,
          mapTypeControl: false,
          streetViewControl: mode === "marketplace",
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: "cooperative",
          clickableIcons: true,
        });

        gmapInstanceRef.current = map;
        gmapZoomListenerRef.current = map.addListener("zoom_changed", () => {
          const nextZoom = map.getZoom();
          if (typeof nextZoom === "number") setZoom(nextZoom);
        });
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setReady(false);
        setEngine("leaflet");
      });

    return () => {
      cancelled = true;
      gmapZoomListenerRef.current?.remove();
      gmapZoomListenerRef.current = null;
      gmapOverlaysRef.current.forEach((ov) => ov.setMap(null));
      gmapOverlaysRef.current = [];
      gmapPolygonsRef.current.forEach((poly) => poly.setMap(null));
      gmapPolygonsRef.current = [];
      gmapInstanceRef.current = null;
    };
    // Intentionally initializes once per engine/mode mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, apiKey, mode]);

  // =========================================================================
  // ENGINE B: Live Interactive Leaflet Satellite + Hybrid + Road Map (zero API key)
  // =========================================================================
  useEffect(() => {
    if (engine !== "leaflet") return;
    let cancelled = false;

    import("leaflet")
      .then((mod) => {
        const L = (mod.default ?? mod) as typeof LeafletNS;
        if (cancelled || !containerRef.current) return;
        leafletNsRef.current = L;

        // Clear any stale DOM from an aborted Google Maps attempt
        containerRef.current.innerHTML = "";

        const map = L.map(containerRef.current, {
          center: [focusTarget.lat, focusTarget.lng],
          zoom: mode === "detail" ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM,
          minZoom: 10,
          maxZoom: 19,
          zoomControl: true,
          scrollWheelZoom: mode === "marketplace",
          attributionControl: true,
        });

        const tileGroup = L.layerGroup().addTo(map);
        const polygonGroup = L.layerGroup().addTo(map);
        const markerGroup = L.layerGroup().addTo(map);

        leafletMapRef.current = map;
        leafletTileGroupRef.current = tileGroup;
        leafletPolygonGroupRef.current = polygonGroup;
        leafletMarkerGroupRef.current = markerGroup;

        map.on("zoomend", () => {
          setZoom(map.getZoom());
        });

        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });

    return () => {
      cancelled = true;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
      leafletTileGroupRef.current = null;
      leafletPolygonGroupRef.current = null;
      leafletMarkerGroupRef.current = null;
      leafletGpsMarkerRef.current = null;
      setReady(false);
    };
    // Intentionally initializes once per engine/mode mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, mode]);

  // Sync map layer (Hybrid / Satellite / Road) across both engines
  useEffect(() => {
    if (!ready) return;

    if (engine === "google-js" && gmapInstanceRef.current) {
      gmapInstanceRef.current.setMapTypeId(mapType);
      return;
    }

    if (engine === "leaflet" && leafletNsRef.current && leafletTileGroupRef.current) {
      const L = leafletNsRef.current;
      const group = leafletTileGroupRef.current;
      group.clearLayers();

      if (mapType === "roadmap") {
        L.tileLayer(LIVE_TILE_LAYERS.roadmap.url, {
          attribution: LIVE_TILE_LAYERS.roadmap.attribution,
          maxZoom: LIVE_TILE_LAYERS.roadmap.maxZoom,
        }).addTo(group);
      } else if (mapType === "satellite") {
        L.tileLayer(LIVE_TILE_LAYERS.satellite.url, {
          attribution: LIVE_TILE_LAYERS.satellite.attribution,
          maxZoom: LIVE_TILE_LAYERS.satellite.maxZoom,
        }).addTo(group);
      } else {
        // Hybrid: live aerial satellite imagery + roads + barangay/city labels
        L.tileLayer(LIVE_TILE_LAYERS.satellite.url, {
          attribution: LIVE_TILE_LAYERS.satellite.attribution,
          maxZoom: LIVE_TILE_LAYERS.satellite.maxZoom,
        }).addTo(group);
        L.tileLayer(LIVE_TILE_LAYERS.hybridRoads.url, {
          maxZoom: LIVE_TILE_LAYERS.hybridRoads.maxZoom,
          opacity: 0.85,
        }).addTo(group);
        L.tileLayer(LIVE_TILE_LAYERS.hybridLabels.url, {
          maxZoom: LIVE_TILE_LAYERS.hybridLabels.maxZoom,
          opacity: 0.95,
        }).addTo(group);
      }
    }
  }, [engine, mapType, ready]);

  // Smoothly pan/fly to selected property when changed from list or sidebar
  useEffect(() => {
    if (!ready || !selectedProperty) return;
    if (!isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)) return;

    if (engine === "google-js" && gmapInstanceRef.current) {
      gmapInstanceRef.current.panTo({
        lat: selectedProperty.latitude,
        lng: selectedProperty.longitude,
      });
      return;
    }

    if (engine === "leaflet" && leafletMapRef.current) {
      const currentZoom = leafletMapRef.current.getZoom();
      const targetZoom = mode === "detail" ? DETAIL_MAP_ZOOM : Math.max(currentZoom, 14);
      leafletMapRef.current.flyTo(
        [selectedProperty.latitude, selectedProperty.longitude],
        targetZoom,
        { duration: 0.45 },
      );
    }
  }, [engine, ready, selectedProperty, mode]);

  // Render YuTara price markers + parcelBoundary polygons on the active engine
  useEffect(() => {
    if (!ready) return;

    const clusters = mode === "detail"
      ? validListings.map((p) => ({
          id: `single-${p.id}`,
          center: { lat: p.latitude, lng: p.longitude },
          properties: [p],
        }))
      : clusterPropertiesByDistance(validListings, zoom);

    // --- Google Maps JS API overlays & polygons ---
    if (engine === "google-js") {
      const map = gmapInstanceRef.current;
      const mapsApi = gmapsNsRef.current;
      if (!map || !mapsApi) return;
      const gmaps: GoogleMapsNamespace = mapsApi;

      gmapOverlaysRef.current.forEach((ov) => ov.setMap(null));
      gmapOverlaysRef.current = [];
      gmapPolygonsRef.current.forEach((poly) => poly.setMap(null));
      gmapPolygonsRef.current = [];

      for (const property of validListings) {
        if (!property.parcelBoundary || property.parcelBoundary.length < 3) continue;
        const paths = property.parcelBoundary
          .filter(([lat, lng]) => isValidCoordinate(lat, lng))
          .map(([lat, lng]) => ({ lat, lng }));
        if (paths.length < 3) continue;
        const isSelected = selectedProperty?.id === property.id;
        const polygon = new gmaps.Polygon({
          paths,
          strokeColor: isSelected ? "#bc7046" : "#704126",
          strokeOpacity: 0.95,
          strokeWeight: isSelected ? 3 : 2,
          fillColor: isSelected ? "#b5c954" : "#718215",
          fillOpacity: isSelected ? 0.34 : 0.22,
          map,
          clickable: false,
        });
        gmapPolygonsRef.current.push(polygon);
      }

      class YuTaraPinOverlay extends gmaps.OverlayView {
        private div: HTMLButtonElement | null = null;
        private readonly position: { lat: number; lng: number };
        private readonly label: string;
        private readonly isCluster: boolean;
        private readonly isSelected: boolean;
        private readonly title: string;
        private readonly onClick: () => void;

        constructor(opts: {
          position: { lat: number; lng: number };
          label: string;
          isCluster: boolean;
          isSelected: boolean;
          title: string;
          onClick: () => void;
        }) {
          super();
          this.position = opts.position;
          this.label = opts.label;
          this.isCluster = opts.isCluster;
          this.isSelected = opts.isSelected;
          this.title = opts.title;
          this.onClick = opts.onClick;
        }

        onAdd() {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = [
            "gmap-pin",
            this.isCluster ? "gmap-pin-cluster" : "",
            this.isSelected ? "gmap-pin-selected" : "",
          ]
            .filter(Boolean)
            .join(" ");
          btn.textContent = this.label;
          btn.title = this.title;
          btn.setAttribute("aria-label", this.title);
          btn.addEventListener("click", (event) => {
            event.stopPropagation();
            this.onClick();
          });
          this.div = btn;
          this.getPanes()?.overlayMouseTarget.appendChild(btn);
        }

        draw() {
          if (!this.div) return;
          const projection = this.getProjection();
          if (!projection) return;
          const point = projection.fromLatLngToDivPixel(
            new gmaps.LatLng(this.position.lat, this.position.lng),
          );
          if (!point) return;
          this.div.style.left = `${point.x}px`;
          this.div.style.top = `${point.y}px`;
        }

        onRemove() {
          if (this.div?.parentNode) this.div.parentNode.removeChild(this.div);
          this.div = null;
        }
      }

      for (const cluster of clusters) {
        const isCluster = cluster.properties.length > 1;
        const selectedIdx = cluster.properties.findIndex((p) => p.id === selectedProperty?.id);
        const primary = selectedIdx >= 0 ? cluster.properties[selectedIdx] : cluster.properties[0];
        const isSelected = selectedIdx >= 0;

        const overlay = new YuTaraPinOverlay({
          position: cluster.center,
          label: isCluster
            ? `${cluster.properties.length} lots`
            : formatCompactPrice(primary.price),
          isCluster,
          isSelected,
          title: isCluster
            ? `${cluster.properties.length} nearby lots — click to zoom in`
            : `${primary.title} (${formatCompactPrice(primary.price)})`,
          onClick: () => {
            if (isCluster) {
              const currentZoom = map.getZoom() ?? DEFAULT_MAP_ZOOM;
              map.panTo(cluster.center);
              map.setZoom(Math.min(18, currentZoom + 2));
              const nextIndex = selectedIdx < 0 ? 0 : (selectedIdx + 1) % cluster.properties.length;
              onSelectRef.current?.(cluster.properties[nextIndex].id);
            } else {
              onSelectRef.current?.(primary.id);
            }
          },
        });
        overlay.setMap(map);
        gmapOverlaysRef.current.push(overlay);
      }
      return;
    }

    // --- Leaflet live markers & parcel polygons ---
    const L = leafletNsRef.current;
    const map = leafletMapRef.current;
    const markerGroup = leafletMarkerGroupRef.current;
    const polygonGroup = leafletPolygonGroupRef.current;
    if (!L || !map || !markerGroup || !polygonGroup) return;

    markerGroup.clearLayers();
    polygonGroup.clearLayers();

    for (const property of validListings) {
      if (!property.parcelBoundary || property.parcelBoundary.length < 3) continue;
      const latlngs = property.parcelBoundary.filter(([lat, lng]) => isValidCoordinate(lat, lng));
      if (latlngs.length < 3) continue;
      const isSelected = selectedProperty?.id === property.id;
      L.polygon(latlngs, {
        color: isSelected ? "#bc7046" : "#704126",
        weight: isSelected ? 3 : 2,
        opacity: 0.95,
        fillColor: isSelected ? "#b5c954" : "#718215",
        fillOpacity: isSelected ? 0.34 : 0.22,
      }).addTo(polygonGroup);
    }

    for (const cluster of clusters) {
      const isCluster = cluster.properties.length > 1;
      const selectedIdx = cluster.properties.findIndex((p) => p.id === selectedProperty?.id);
      const primary = selectedIdx >= 0 ? cluster.properties[selectedIdx] : cluster.properties[0];
      const isSelected = selectedIdx >= 0;

      const label = isCluster
        ? `${cluster.properties.length} lots`
        : formatCompactPrice(primary.price);
      const pinClasses = [
        "gmap-pin",
        "gmap-pin-leaflet",
        isCluster ? "gmap-pin-cluster" : "",
        isSelected ? "gmap-pin-selected" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const safeTitle = (isCluster
        ? `${cluster.properties.length} nearby lots — click to zoom in`
        : `${primary.title} (${formatCompactPrice(primary.price)})`
      ).replace(/"/g, "&quot;");

      const icon = L.divIcon({
        className: "gmap-leaflet-pin-wrap",
        html: `<button type="button" class="${pinClasses}" title="${safeTitle}" aria-label="${safeTitle}">${label}</button>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([cluster.center.lat, cluster.center.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : isCluster ? 200 : 100,
      }).addTo(markerGroup);

      marker.on("click", () => {
        if (isCluster) {
          const nextZoom = Math.min(18, map.getZoom() + 2);
          map.flyTo([cluster.center.lat, cluster.center.lng], nextZoom, { duration: 0.45 });
          const nextIndex = selectedIdx < 0 ? 0 : (selectedIdx + 1) % cluster.properties.length;
          onSelectRef.current?.(cluster.properties[nextIndex].id);
        } else {
          onSelectRef.current?.(primary.id);
        }
      });
    }
  }, [engine, ready, validListings, selectedProperty, zoom, mode]);

  const fitAllListings = useCallback(() => {
    if (!ready) return;

    if (engine === "google-js" && gmapInstanceRef.current && gmapsNsRef.current) {
      const map = gmapInstanceRef.current;
      const gmaps = gmapsNsRef.current;
      if (mode === "detail" && selectedProperty && isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)) {
        map.panTo({ lat: selectedProperty.latitude, lng: selectedProperty.longitude });
        map.setZoom(DETAIL_MAP_ZOOM);
        return;
      }
      if (validListings.length <= 1) {
        map.panTo(focusTarget);
        map.setZoom(validListings.length === 1 ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM);
        return;
      }
      const bounds = new gmaps.LatLngBounds();
      validListings.forEach((p) => bounds.extend({ lat: p.latitude, lng: p.longitude }));
      map.fitBounds(bounds, 56);
      return;
    }

    if (engine === "leaflet" && leafletMapRef.current && leafletNsRef.current) {
      const map = leafletMapRef.current;
      const L = leafletNsRef.current;
      if (mode === "detail" && selectedProperty && isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)) {
        map.flyTo([selectedProperty.latitude, selectedProperty.longitude], DETAIL_MAP_ZOOM, { duration: 0.45 });
        return;
      }
      if (validListings.length <= 1) {
        map.flyTo([focusTarget.lat, focusTarget.lng], validListings.length === 1 ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM, { duration: 0.45 });
        return;
      }
      const bounds = L.latLngBounds(validListings.map((p) => [p.latitude, p.longitude] as [number, number]));
      map.flyToBounds(bounds, { padding: [44, 44], maxZoom: 16, duration: 0.45 });
    }
  }, [engine, ready, mode, selectedProperty, validListings, focusTarget]);

  const locateMe = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("GPS unavailable in this browser.");
      return;
    }
    setLocating(true);
    setGpsStatus("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        if (!isValidCoordinate(latitude, longitude)) return;
        setGpsStatus(`Live GPS: ${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E`);

        if (engine === "google-js" && gmapInstanceRef.current) {
          gmapInstanceRef.current.panTo({ lat: latitude, lng: longitude });
          gmapInstanceRef.current.setZoom(15);
          return;
        }
        if (engine === "leaflet" && leafletMapRef.current && leafletNsRef.current) {
          const L = leafletNsRef.current;
          const map = leafletMapRef.current;
          if (leafletGpsMarkerRef.current) {
            leafletGpsMarkerRef.current.remove();
          }
          leafletGpsMarkerRef.current = L.circleMarker([latitude, longitude], {
            radius: 8,
            color: "#ffffff",
            weight: 3,
            fillColor: "#2563eb",
            fillOpacity: 1,
          })
            .bindTooltip("Your live location", { direction: "top" })
            .addTo(map);
          map.flyTo([latitude, longitude], 15, { duration: 0.5 });
        }
      },
      () => {
        setLocating(false);
        setGpsStatus("Location permission denied.");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [engine]);

  const placeUrl = buildGoogleMapsPlaceUrl(focusTarget.lat, focusTarget.lng);
  const directionsUrl = buildGoogleMapsDirectionsUrl(focusTarget.lat, focusTarget.lng);
  const streetViewUrl = buildGoogleMapsStreetViewUrl(focusTarget.lat, focusTarget.lng);

  return (
    <div className={`gmap-shell ${mode === "detail" ? "gmap-shell-detail" : ""}`}>
      <div className="gmap-toolbar" role="toolbar" aria-label="Live map view controls">
        <div className="gmap-type-group" role="group" aria-label="Map layer">
          <span className="gmap-type-icon" aria-hidden="true">
            <Layers size={13} />
          </span>
          {(["hybrid", "satellite", "roadmap"] as const).map((layer) => (
            <button
              key={layer}
              type="button"
              className={`gmap-type-btn ${mapType === layer ? "active" : ""}`}
              aria-pressed={mapType === layer}
              onClick={() => setMapType(layer)}
            >
              {layer === "hybrid" ? "Hybrid" : layer === "satellite" ? "Satellite" : "Road"}
            </button>
          ))}
        </div>

        <div className="gmap-toolbar-actions">
          <button
            type="button"
            className="gmap-action-btn"
            onClick={fitAllListings}
            title={mode === "detail" ? "Recenter on lot" : "Fit all Panabo lots"}
          >
            <Maximize2 size={13} />
            <span>{mode === "detail" ? "Recenter" : "Fit all"}</span>
          </button>
          {mode === "marketplace" && (
            <button
              type="button"
              className={`gmap-action-btn ${locating ? "active" : ""}`}
              onClick={locateMe}
              disabled={locating}
              title="Center on your live GPS location"
            >
              <Crosshair size={13} />
              <span>{locating ? "Locating…" : "My location"}</span>
            </button>
          )}
          <a
            className="gmap-action-btn"
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open Google Street View near this lot"
          >
            <Eye size={13} />
            <span>Street View</span>
          </a>
          <a
            className="gmap-action-btn"
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Get turn-by-turn directions in Google Maps"
          >
            <Navigation size={13} />
            <span>Directions</span>
          </a>
          <a
            className="gmap-action-btn gmap-action-accent"
            href={placeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open exact pin in Google Maps"
          >
            <ExternalLink size={13} />
            <span>Google Maps</span>
          </a>
        </div>
      </div>

      <div className="gmap-viewport" style={height ? { height } : undefined}>
        <div
          ref={containerRef}
          className="gmap-canvas"
          aria-label="Live interactive satellite and road map of Panabo City properties"
        />

        {!ready && (
          <div className="gmap-loading" role="status">
            <span className="spinner" />
            <span>Loading live satellite map…</span>
          </div>
        )}
      </div>

      <div className="gmap-status-bar">
        <span className="gmap-status-coords">
          <Compass size={12} />
          {focusTarget.lat.toFixed(4)}° N, {focusTarget.lng.toFixed(4)}° E
          {selectedProperty ? ` · ${selectedProperty.barangay}, Panabo City` : " · Panabo City"}
          {gpsStatus ? ` · ${gpsStatus}` : ""}
        </span>
        <span className="gmap-status-badge gmap-status-live">
          <span className="gmap-live-dot" aria-hidden="true" />
          {engine === "google-js" ? "Live Google Maps JS" : "Live Satellite Map"} ·{" "}
          {validListings.length} {validListings.length === 1 ? "lot" : "lots"}
        </span>
      </div>
    </div>
  );
}
