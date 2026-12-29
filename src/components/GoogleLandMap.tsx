"use client";

import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import {
  Compass,
  Crosshair,
  Expand,
  ExternalLink,
  Eye,
  Layers,
  MapPin,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  ZoomIn,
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
  formatDistanceKm,
  getGoogleMapsApiKey,
  GoogleMapsListener,
  GoogleMapsMapInstance,
  GoogleMapsNamespace,
  GoogleMapsOverlayViewInstance,
  GoogleMapsPolygonInstance,
  GoogleMapTypeId,
  hasGoogleMapsAuthFailed,
  haversineDistanceKm,
  isValidCoordinate,
  LatLngLiteral,
  LAYERS_THUMBNAIL_TILES,
  LIVE_TILE_LAYERS,
  loadGoogleMapsApi,
  PANABO_CENTER,
  reverseGeocodeStreet,
  STREET_LEVEL_ZOOM,
  subscribeGoogleMapsAuthFailure,
  toGoogleMapTypeId,
} from "@/lib/google-maps";
import {
  clampToPanaboBounds,
  isPointInPanaboBounds,
  PANABO_BOUNDARY_POLYGON,
  PANABO_BOUNDS,
  PANABO_MAX_ZOOM,
  PANABO_MIN_ZOOM,
  PANABO_POLYGON_BOUNDS,
  WORLD_OUTER_RING,
} from "@/lib/panabo-boundary";

type MapEngine = "google-js" | "leaflet";

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getMaskStyle(mapType: GoogleMapTypeId) {
  return mapType === "street"
    ? { fillColor: "#f3f1ea", fillOpacity: 1 }
    : { fillColor: "#131815", fillOpacity: 1 };
}

function getBorderStyle(mapType: GoogleMapTypeId) {
  return mapType === "street"
    ? {
        haloColor: "#2c1d12",
        haloOpacity: 0.14,
        strokeColor: "#c93b2b",
        strokeOpacity: 0.92,
      }
    : {
        haloColor: "#000000",
        haloOpacity: 0.34,
        strokeColor: "#ea4335",
        strokeOpacity: 0.94,
      };
}

function computeLockedMinZoom(fittedZoom: number): number {
  return Math.max(10.5, Math.round((fittedZoom - 0.25) * 4) / 4);
}

const PANABO_LATLNG_PATH: LatLngLiteral[] = PANABO_BOUNDARY_POLYGON.map(([lat, lng]) => ({
  lat,
  lng,
}));
const WORLD_OUTER_LATLNG_PATH: LatLngLiteral[] = WORLD_OUTER_RING.map(([lat, lng]) => ({
  lat,
  lng,
}));

interface GoogleLandMapProps {
  listings: MarketplaceProperty[];
  selectedProperty?: MarketplaceProperty;
  onSelectProperty?: (id: number) => void;
  mode?: "marketplace" | "detail";
  height?: number;
  streetFocusTrigger?: number;
}

export function GoogleLandMap({
  listings,
  selectedProperty,
  onSelectProperty,
  mode = "marketplace",
  height,
  streetFocusTrigger = 0,
}: GoogleLandMapProps) {
  const apiKey = getGoogleMapsApiKey();
  const [engine, setEngine] = useState<MapEngine>(() =>
    apiKey && !hasGoogleMapsAuthFailed() ? "google-js" : "leaflet",
  );
  const [ready, setReady] = useState(false);
  const [mapType, setMapType] = useState<GoogleMapTypeId>(mode === "detail" ? "hybrid" : "street");
  const [zoom, setZoom] = useState<number>(mode === "detail" ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM);
  const [minZoomLevel, setMinZoomLevel] = useState<number>(PANABO_MIN_ZOOM);
  const [locating, setLocating] = useState(false);
  const [userGps, setUserGps] = useState<LatLngLiteral | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [liveStreetLabel, setLiveStreetLabel] = useState<string>("");

  const viewportRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectProperty);

  // Google Maps JS API refs
  const gmapsNsRef = useRef<GoogleMapsNamespace | null>(null);
  const gmapInstanceRef = useRef<GoogleMapsMapInstance | null>(null);
  const gmapMaskPolygonRef = useRef<GoogleMapsPolygonInstance | null>(null);
  const gmapHaloPolygonRef = useRef<GoogleMapsPolygonInstance | null>(null);
  const gmapBorderPolygonRef = useRef<GoogleMapsPolygonInstance | null>(null);
  const gmapOverlaysRef = useRef<GoogleMapsOverlayViewInstance[]>([]);
  const gmapPolygonsRef = useRef<GoogleMapsPolygonInstance[]>([]);
  const gmapZoomListenerRef = useRef<GoogleMapsListener | null>(null);

  // Leaflet live map refs
  const leafletNsRef = useRef<typeof LeafletNS | null>(null);
  const leafletMapRef = useRef<LeafletNS.Map | null>(null);
  const leafletTileGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletMaskPolygonRef = useRef<LeafletNS.Polygon | null>(null);
  const leafletHaloPolygonRef = useRef<LeafletNS.Polygon | null>(null);
  const leafletBorderPolygonRef = useRef<LeafletNS.Polygon | null>(null);
  const leafletMarkerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletPolygonGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const leafletGpsGroupRef = useRef<LeafletNS.LayerGroup | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectProperty;
  }, [onSelectProperty]);

  // Close fullscreen cleanly on Escape
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  // Dynamic resize & orientation safety: never leave gray tile strips or out-of-bounds centers
  useEffect(() => {
    if (!ready || engine !== "leaflet") return;
    const el = viewportRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const handleResize = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const map = leafletMapRef.current;
        const L = leafletNsRef.current;
        if (!map || !L) return;
        map.invalidateSize({ animate: false, pan: false });
        if (mode === "marketplace") {
          const panaboBounds = L.latLngBounds(
            [PANABO_POLYGON_BOUNDS.south, PANABO_POLYGON_BOUNDS.west],
            [PANABO_POLYGON_BOUNDS.north, PANABO_POLYGON_BOUNDS.east],
          );
          map.setMinZoom(10.5);
          const fitZoom = map.getBoundsZoom(panaboBounds, false, L.point(28, 28));
          const lockedMin = computeLockedMinZoom(fitZoom);
          map.setMinZoom(lockedMin);
          setMinZoomLevel(lockedMin);
        }
        const center = map.getCenter();
        if (!isPointInPanaboBounds(center.lat, center.lng)) {
          const clamped = clampToPanaboBounds(center.lat, center.lng);
          map.setView([clamped.lat, clamped.lng], map.getZoom(), { animate: false });
        } else {
          const maxBounds = L.latLngBounds(
            [PANABO_BOUNDS.south, PANABO_BOUNDS.west],
            [PANABO_BOUNDS.north, PANABO_BOUNDS.east],
          );
          map.panInsideBounds(maxBounds, { animate: false });
        }
      });
    };

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    observer?.observe(el);
    window.addEventListener("orientationchange", handleResize);
    window.addEventListener("resize", handleResize);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("orientationchange", handleResize);
      window.removeEventListener("resize", handleResize);
    };
  }, [ready, engine, mode]);

  // Trigger Leaflet invalidateSize when fullscreen toggles
  useEffect(() => {
    if (!ready || engine !== "leaflet" || !leafletMapRef.current) return;
    const timer = window.setTimeout(() => {
      leafletMapRef.current?.invalidateSize({ animate: false });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isFullscreen, ready, engine]);

  const validListings = useMemo(
    () =>
      listings.filter(
        (item) =>
          isValidCoordinate(item.latitude, item.longitude) &&
          isPointInPanaboBounds(item.latitude, item.longitude),
      ),
    [listings],
  );

  const focusTarget = useMemo(() => {
    if (
      selectedProperty &&
      isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)
    ) {
      const clamped = clampToPanaboBounds(selectedProperty.latitude, selectedProperty.longitude);
      return {
        lat: clamped.lat,
        lng: clamped.lng,
        title: selectedProperty.title,
        address: selectedProperty.generalAddress || `${selectedProperty.barangay}, Panabo City`,
      };
    }
    const bounds = computeCoordinateBounds(
      validListings.map((p) => ({ lat: p.latitude, lng: p.longitude })),
    );
    if (bounds) {
      const clamped = clampToPanaboBounds(bounds.center.lat, bounds.center.lng);
      return {
        lat: clamped.lat,
        lng: clamped.lng,
        title: "Panabo City, Davao del Norte",
        address: "Panabo City, Davao del Norte",
      };
    }
    return {
      lat: PANABO_CENTER.lat,
      lng: PANABO_CENTER.lng,
      title: "Panabo City, Davao del Norte",
      address: "Panabo City, Davao del Norte",
    };
  }, [selectedProperty, validListings]);

  // Live reverse-geocode active lot street address cleanly (with instant fallback)
  useEffect(() => {
    const controller = new AbortController();
    setLiveStreetLabel("");
    reverseGeocodeStreet(focusTarget.lat, focusTarget.lng, controller.signal).then((street) => {
      if (!controller.signal.aborted && street) {
        setLiveStreetLabel(street);
      }
    });
    return () => controller.abort();
  }, [focusTarget.lat, focusTarget.lng]);

  const distanceLabel = useMemo(() => {
    if (!userGps) return "";
    const km = haversineDistanceKm(userGps, { lat: focusTarget.lat, lng: focusTarget.lng });
    return formatDistanceKm(km);
  }, [userGps, focusTarget.lat, focusTarget.lng]);

  // Subscribe to Google Maps auth failures -> switch automatically to live Leaflet engine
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
          minZoom: Math.floor(PANABO_MIN_ZOOM),
          maxZoom: PANABO_MAX_ZOOM,
          restriction: {
            latLngBounds: {
              north: PANABO_BOUNDS.north,
              south: PANABO_BOUNDS.south,
              east: PANABO_BOUNDS.east,
              west: PANABO_BOUNDS.west,
            },
            strictBounds: true,
          },
          mapTypeId: toGoogleMapTypeId(mapType),
          disableDefaultUI: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: false,
          gestureHandling: "cooperative",
          clickableIcons: true,
        });

        // 100% solid opaque cutout mask outside Panabo City (zero ghost neighboring cities)
        const maskStyle = getMaskStyle(mapType);
        const borderStyle = getBorderStyle(mapType);
        gmapMaskPolygonRef.current = new gmaps.Polygon({
          paths: [WORLD_OUTER_LATLNG_PATH, PANABO_LATLNG_PATH],
          strokeColor: borderStyle.strokeColor,
          strokeOpacity: 0,
          strokeWeight: 0,
          fillColor: maskStyle.fillColor,
          fillOpacity: maskStyle.fillOpacity,
          map,
          clickable: false,
          zIndex: 1,
        });

        // Soft editorial shadow halo beneath the Panabo City border
        gmapHaloPolygonRef.current = new gmaps.Polygon({
          paths: PANABO_LATLNG_PATH,
          strokeColor: borderStyle.haloColor,
          strokeOpacity: borderStyle.haloOpacity,
          strokeWeight: 7,
          fillColor: borderStyle.haloColor,
          fillOpacity: 0,
          map,
          clickable: false,
          zIndex: 2,
        });

        // Crisp hairline Panabo City administrative border
        gmapBorderPolygonRef.current = new gmaps.Polygon({
          paths: PANABO_LATLNG_PATH,
          strokeColor: borderStyle.strokeColor,
          strokeOpacity: borderStyle.strokeOpacity,
          strokeWeight: 2,
          fillColor: borderStyle.strokeColor,
          fillOpacity: 0,
          map,
          clickable: false,
          zIndex: 3,
        });

        if (mode === "marketplace") {
          const panaboBounds = new gmaps.LatLngBounds();
          panaboBounds.extend({
            lat: PANABO_POLYGON_BOUNDS.south,
            lng: PANABO_POLYGON_BOUNDS.west,
          });
          panaboBounds.extend({
            lat: PANABO_POLYGON_BOUNDS.north,
            lng: PANABO_POLYGON_BOUNDS.east,
          });
          map.fitBounds(panaboBounds, 14);
        }

        gmapInstanceRef.current = map;
        setMinZoomLevel(Math.floor(PANABO_MIN_ZOOM));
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
      gmapMaskPolygonRef.current?.setMap(null);
      gmapMaskPolygonRef.current = null;
      gmapHaloPolygonRef.current?.setMap(null);
      gmapHaloPolygonRef.current = null;
      gmapBorderPolygonRef.current?.setMap(null);
      gmapBorderPolygonRef.current = null;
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
  // ENGINE B: Strict Panabo-Only Leaflet Engine with Authentic Google Maps UI
  // =========================================================================
  useEffect(() => {
    if (engine !== "leaflet") return;
    let cancelled = false;

    import("leaflet")
      .then((mod) => {
        const L = (mod.default ?? mod) as typeof LeafletNS;
        if (cancelled || !containerRef.current) return;
        leafletNsRef.current = L;
        containerRef.current.innerHTML = "";

        const maxBounds = L.latLngBounds(
          [PANABO_BOUNDS.south, PANABO_BOUNDS.west],
          [PANABO_BOUNDS.north, PANABO_BOUNDS.east],
        );

        const map = L.map(containerRef.current, {
          center: [focusTarget.lat, focusTarget.lng],
          zoom: mode === "detail" ? DETAIL_MAP_ZOOM : DEFAULT_MAP_ZOOM,
          minZoom: mode === "marketplace" ? 10.5 : PANABO_MIN_ZOOM,
          maxZoom: PANABO_MAX_ZOOM,
          zoomSnap: 0.25,
          zoomDelta: 0.5,
          maxBounds,
          maxBoundsViscosity: 1.0,
          worldCopyJump: false,
          bounceAtZoomLimits: true,
          zoomControl: false,
          scrollWheelZoom: mode === "marketplace",
          attributionControl: true,
        });

        // Dedicated non-interactive pane below parcel polygons & pins for the outside-Panabo mask
        const maskPane = map.createPane("panaboMaskPane");
        maskPane.style.zIndex = "350";
        maskPane.style.pointerEvents = "none";

        const maskRenderer = L.svg({ padding: 0.5, pane: "panaboMaskPane" });
        const tileGroup = L.layerGroup().addTo(map);

        const initialMask = getMaskStyle(mapType);
        const initialBorder = getBorderStyle(mapType);
        const outerRing = WORLD_OUTER_RING.map(([lat, lng]) => [lat, lng] as [number, number]);
        const panaboRing = PANABO_BOUNDARY_POLYGON.map(
          ([lat, lng]) => [lat, lng] as [number, number],
        );

        // 100% solid opaque cutout outside Panabo City — zero ghost neighboring municipalities
        const maskPolygon = L.polygon([outerRing, panaboRing], {
          pane: "panaboMaskPane",
          renderer: maskRenderer,
          interactive: false,
          stroke: false,
          fillColor: initialMask.fillColor,
          fillOpacity: initialMask.fillOpacity,
          fillRule: "evenodd",
        }).addTo(map);

        // Soft outer shadow halo beneath the Panabo City border
        const haloPolygon = L.polygon(panaboRing, {
          pane: "panaboMaskPane",
          renderer: maskRenderer,
          interactive: false,
          fill: false,
          color: initialBorder.haloColor,
          weight: 7,
          opacity: initialBorder.haloOpacity,
          lineJoin: "round",
          lineCap: "round",
        }).addTo(map);

        // Crisp hairline solid municipal border around Panabo City
        const borderPolygon = L.polygon(panaboRing, {
          pane: "panaboMaskPane",
          renderer: maskRenderer,
          interactive: false,
          fill: false,
          color: initialBorder.strokeColor,
          weight: 2,
          opacity: initialBorder.strokeOpacity,
          lineJoin: "round",
          lineCap: "round",
        }).addTo(map);

        const polygonGroup = L.layerGroup().addTo(map);
        const gpsGroup = L.layerGroup().addTo(map);
        const markerGroup = L.layerGroup().addTo(map);

        leafletMapRef.current = map;
        leafletTileGroupRef.current = tileGroup;
        leafletMaskPolygonRef.current = maskPolygon;
        leafletHaloPolygonRef.current = haloPolygon;
        leafletBorderPolygonRef.current = borderPolygon;
        leafletPolygonGroupRef.current = polygonGroup;
        leafletGpsGroupRef.current = gpsGroup;
        leafletMarkerGroupRef.current = markerGroup;

        map.on("zoomend", () => {
          setZoom(map.getZoom());
        });

        // Guarantee programmatic panTo/setView calls stay strictly locked inside PANABO_BOUNDS
        let clamping = false;
        map.on("moveend", () => {
          if (clamping) return;
          const c = map.getCenter();
          if (!isPointInPanaboBounds(c.lat, c.lng)) {
            clamping = true;
            const clamped = clampToPanaboBounds(c.lat, c.lng);
            map.setView([clamped.lat, clamped.lng], map.getZoom(), { animate: false });
            clamping = false;
          }
        });

        // On marketplace initial view, frame Panabo City tightly using fractional zoom
        if (mode === "marketplace") {
          const panaboFrameBounds = L.latLngBounds(
            [PANABO_POLYGON_BOUNDS.south, PANABO_POLYGON_BOUNDS.west],
            [PANABO_POLYGON_BOUNDS.north, PANABO_POLYGON_BOUNDS.east],
          );
          map.fitBounds(panaboFrameBounds, { padding: [14, 14] });
          const fittedZoom = map.getZoom();
          const lockedMin = computeLockedMinZoom(fittedZoom);
          map.setMinZoom(lockedMin);
          setMinZoomLevel(lockedMin);
          setZoom(fittedZoom);
        } else {
          setMinZoomLevel(PANABO_MIN_ZOOM);
        }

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
      leafletMaskPolygonRef.current = null;
      leafletHaloPolygonRef.current = null;
      leafletBorderPolygonRef.current = null;
      leafletPolygonGroupRef.current = null;
      leafletMarkerGroupRef.current = null;
      leafletGpsGroupRef.current = null;
      setReady(false);
    };
    // Intentionally initializes once per engine/mode mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, mode]);

  // Sync Map / Hybrid / Satellite tile layers + outside-Panabo mask & border tint cleanly
  useEffect(() => {
    if (!ready) return;
    const maskStyle = getMaskStyle(mapType);
    const borderStyle = getBorderStyle(mapType);

    if (engine === "google-js" && gmapInstanceRef.current) {
      gmapInstanceRef.current.setMapTypeId(toGoogleMapTypeId(mapType));
      gmapMaskPolygonRef.current?.setOptions?.({
        fillColor: maskStyle.fillColor,
        fillOpacity: maskStyle.fillOpacity,
      });
      gmapHaloPolygonRef.current?.setOptions?.({
        strokeColor: borderStyle.haloColor,
        strokeOpacity: borderStyle.haloOpacity,
      });
      gmapBorderPolygonRef.current?.setOptions?.({
        strokeColor: borderStyle.strokeColor,
        strokeOpacity: borderStyle.strokeOpacity,
      });
      return;
    }

    if (engine === "leaflet" && leafletNsRef.current && leafletTileGroupRef.current) {
      const L = leafletNsRef.current;
      const group = leafletTileGroupRef.current;
      let disposed = false;
      group.clearLayers();

      leafletMaskPolygonRef.current?.setStyle({
        fillColor: maskStyle.fillColor,
        fillOpacity: maskStyle.fillOpacity,
      });
      leafletHaloPolygonRef.current?.setStyle({
        color: borderStyle.haloColor,
        opacity: borderStyle.haloOpacity,
      });
      leafletBorderPolygonRef.current?.setStyle({
        color: borderStyle.strokeColor,
        opacity: borderStyle.strokeOpacity,
      });

      if (mapType === "street") {
        // Clean light Google-Maps-like HOT street basemap with Standard OSM automatic fallback
        let fallbackAdded = false;
        const primaryLayer = L.tileLayer(LIVE_TILE_LAYERS.street.url, {
          attribution: LIVE_TILE_LAYERS.street.attribution,
          maxZoom: LIVE_TILE_LAYERS.street.maxZoom,
          maxNativeZoom: LIVE_TILE_LAYERS.street.maxNativeZoom,
          subdomains: ["a", "b", "c"],
        });
        primaryLayer.on("tileerror", () => {
          if (disposed || fallbackAdded) return;
          fallbackAdded = true;
          group.clearLayers();
          L.tileLayer(LIVE_TILE_LAYERS.streetFallback.url, {
            attribution: LIVE_TILE_LAYERS.streetFallback.attribution,
            maxZoom: LIVE_TILE_LAYERS.streetFallback.maxZoom,
            maxNativeZoom: LIVE_TILE_LAYERS.streetFallback.maxNativeZoom,
          }).addTo(group);
        });
        primaryLayer.addTo(group);
      } else if (mapType === "satellite") {
        L.tileLayer(LIVE_TILE_LAYERS.satellite.url, {
          attribution: LIVE_TILE_LAYERS.satellite.attribution,
          maxZoom: LIVE_TILE_LAYERS.satellite.maxZoom,
          maxNativeZoom: LIVE_TILE_LAYERS.satellite.maxNativeZoom,
        }).addTo(group);
      } else {
        // Hybrid: live aerial satellite + road network + barangay & landmark labels
        L.tileLayer(LIVE_TILE_LAYERS.satellite.url, {
          attribution: LIVE_TILE_LAYERS.satellite.attribution,
          maxZoom: LIVE_TILE_LAYERS.satellite.maxZoom,
          maxNativeZoom: LIVE_TILE_LAYERS.satellite.maxNativeZoom,
        }).addTo(group);
        L.tileLayer(LIVE_TILE_LAYERS.hybridRoads.url, {
          maxZoom: LIVE_TILE_LAYERS.hybridRoads.maxZoom,
          maxNativeZoom: LIVE_TILE_LAYERS.hybridRoads.maxNativeZoom,
          opacity: 0.9,
        }).addTo(group);
        L.tileLayer(LIVE_TILE_LAYERS.hybridLabels.url, {
          maxZoom: LIVE_TILE_LAYERS.hybridLabels.maxZoom,
          maxNativeZoom: LIVE_TILE_LAYERS.hybridLabels.maxNativeZoom,
          opacity: 0.95,
        }).addTo(group);
      }

      return () => {
        disposed = true;
      };
    }
  }, [engine, mapType, ready]);

  // Smoothly pan to selected property when user changes selection
  const prevSelectedIdRef = useRef<number | undefined>(selectedProperty?.id);
  useEffect(() => {
    if (!ready || !selectedProperty) return;
    if (prevSelectedIdRef.current === selectedProperty.id) return;
    prevSelectedIdRef.current = selectedProperty.id;
    if (!isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)) return;

    const target = clampToPanaboBounds(selectedProperty.latitude, selectedProperty.longitude);

    if (engine === "google-js" && gmapInstanceRef.current) {
      gmapInstanceRef.current.panTo(target);
      if ((gmapInstanceRef.current.getZoom() ?? DEFAULT_MAP_ZOOM) < 15) {
        gmapInstanceRef.current.setZoom(15);
      }
      return;
    }

    if (engine === "leaflet" && leafletMapRef.current) {
      const currentZoom = leafletMapRef.current.getZoom();
      const targetZoom = mode === "detail" ? DETAIL_MAP_ZOOM : Math.max(currentZoom, 15);
      leafletMapRef.current.flyTo([target.lat, target.lng], targetZoom, { duration: 0.45 });
    }
  }, [engine, ready, selectedProperty, mode]);

  // Zoom straight to street level (z=18) when user clicks street-level button or parent trigger
  const zoomToStreetLevel = useCallback(() => {
    if (!ready) return;
    const target = clampToPanaboBounds(focusTarget.lat, focusTarget.lng);
    if (engine === "google-js" && gmapInstanceRef.current) {
      gmapInstanceRef.current.panTo(target);
      gmapInstanceRef.current.setZoom(STREET_LEVEL_ZOOM);
      return;
    }
    if (engine === "leaflet" && leafletMapRef.current) {
      leafletMapRef.current.flyTo([target.lat, target.lng], STREET_LEVEL_ZOOM, { duration: 0.45 });
    }
  }, [engine, ready, focusTarget.lat, focusTarget.lng]);

  useEffect(() => {
    if (streetFocusTrigger > 0) {
      zoomToStreetLevel();
    }
  }, [streetFocusTrigger, zoomToStreetLevel]);

  // Google Maps style zoom in / out controls
  const handleZoomIn = useCallback(() => {
    if (!ready) return;
    if (engine === "google-js" && gmapInstanceRef.current) {
      const current = gmapInstanceRef.current.getZoom() ?? zoom;
      gmapInstanceRef.current.setZoom(Math.min(PANABO_MAX_ZOOM, current + 1));
      return;
    }
    if (engine === "leaflet" && leafletMapRef.current) {
      const current = leafletMapRef.current.getZoom();
      const step = current >= 17 ? 1 : 0.5;
      leafletMapRef.current.setZoom(Math.min(PANABO_MAX_ZOOM, current + step));
    }
  }, [engine, ready, zoom]);

  const handleZoomOut = useCallback(() => {
    if (!ready) return;
    if (engine === "google-js" && gmapInstanceRef.current) {
      const current = gmapInstanceRef.current.getZoom() ?? zoom;
      gmapInstanceRef.current.setZoom(Math.max(Math.floor(PANABO_MIN_ZOOM), current - 1));
      return;
    }
    if (engine === "leaflet" && leafletMapRef.current) {
      const current = leafletMapRef.current.getZoom();
      const step = current > 17 ? 1 : 0.5;
      leafletMapRef.current.setZoom(Math.max(minZoomLevel, current - step));
    }
  }, [engine, ready, zoom, minZoomLevel]);

  // Render live GPS dot when userGps is inside Panabo City
  useEffect(() => {
    if (!ready || engine !== "leaflet") return;
    const L = leafletNsRef.current;
    const gpsGroup = leafletGpsGroupRef.current;
    if (!L || !gpsGroup) return;
    gpsGroup.clearLayers();
    if (!userGps || !isPointInPanaboBounds(userGps.lat, userGps.lng)) return;

    L.polyline(
      [
        [userGps.lat, userGps.lng],
        [focusTarget.lat, focusTarget.lng],
      ],
      {
        color: "#1a73e8",
        weight: 2,
        opacity: 0.7,
        dashArray: "6 6",
      },
    ).addTo(gpsGroup);

    L.circleMarker([userGps.lat, userGps.lng], {
      radius: 8,
      color: "#ffffff",
      weight: 3,
      fillColor: "#1a73e8",
      fillOpacity: 1,
    })
      .bindTooltip("Your live location", { direction: "top" })
      .addTo(gpsGroup);
  }, [engine, ready, userGps, focusTarget.lat, focusTarget.lng]);

  // Render Google Maps style price pins + approximate parcel footprints
  useEffect(() => {
    if (!ready) return;

    const clusters =
      mode === "detail"
        ? validListings.map((p) => ({
            id: `single-${p.id}`,
            center: { lat: p.latitude, lng: p.longitude },
            properties: [p],
          }))
        : clusterPropertiesByDistance(validListings, zoom);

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
          strokeColor: isSelected ? "#d93025" : "#1a73e8",
          strokeOpacity: 0.92,
          strokeWeight: isSelected ? 2.8 : 1.8,
          fillColor: isSelected ? "#ea4335" : "#4285f4",
          fillOpacity: isSelected ? 0.28 : 0.16,
          map,
          clickable: false,
          zIndex: 4,
        });
        gmapPolygonsRef.current.push(polygon);
      }

      class GooglePricePinOverlay extends gmaps.OverlayView {
        private div: HTMLButtonElement | null = null;
        private readonly position: LatLngLiteral;
        private readonly label: string;
        private readonly isCluster: boolean;
        private readonly isSelected: boolean;
        private readonly title: string;
        private readonly onClick: () => void;

        constructor(opts: {
          position: LatLngLiteral;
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
          btn.style.fontVariantNumeric = "tabular-nums";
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

        const overlay = new GooglePricePinOverlay({
          position: cluster.center,
          label: isCluster
            ? `${cluster.properties.length} lots`
            : formatCompactPrice(primary.price),
          isCluster,
          isSelected,
          title: isCluster
            ? `${cluster.properties.length} lots near Brgy. ${primary.barangay} — click to zoom in`
            : `${primary.title} · Brgy. ${primary.barangay} · ${primary.area.toLocaleString("en-PH")} sqm · ${formatCompactPrice(primary.price)}`,
          onClick: () => {
            if (isCluster) {
              const currentZoom = map.getZoom() ?? DEFAULT_MAP_ZOOM;
              map.panTo(cluster.center);
              map.setZoom(Math.min(STREET_LEVEL_ZOOM, currentZoom + 2));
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

    // Leaflet Google-style price pins & parcel footprints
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
      const poly = L.polygon(latlngs, {
        color: isSelected ? "#d93025" : "#1a73e8",
        weight: isSelected ? 2.8 : 1.8,
        opacity: 0.92,
        fillColor: isSelected ? "#ea4335" : "#4285f4",
        fillOpacity: isSelected ? 0.28 : 0.16,
      })
        .bindTooltip(
          `Brgy. ${property.barangay} · ${property.area.toLocaleString("en-PH")} sqm (approx. footprint)`,
          { sticky: true },
        )
        .addTo(polygonGroup);
      poly.on("click", () => onSelectRef.current?.(property.id));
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

      const safeTitle = escapeHtmlAttr(
        isCluster
          ? `${cluster.properties.length} lots near Brgy. ${primary.barangay} — click to zoom in`
          : `${primary.title} · Brgy. ${primary.barangay} · ${primary.area.toLocaleString("en-PH")} sqm · ${formatCompactPrice(primary.price)}`,
      );
      const safeLabel = escapeHtmlAttr(label);

      const icon = L.divIcon({
        className: "gmap-leaflet-pin-wrap",
        html: `<button type="button" class="${pinClasses}" style="font-variant-numeric:tabular-nums" title="${safeTitle}" aria-label="${safeTitle}">${safeLabel}</button>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([cluster.center.lat, cluster.center.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : isCluster ? 200 : 100,
      }).addTo(markerGroup);

      marker.on("click", () => {
        if (isCluster) {
          const nextZoom = Math.min(STREET_LEVEL_ZOOM, map.getZoom() + 2);
          map.flyTo([cluster.center.lat, cluster.center.lng], nextZoom, { duration: 0.45 });
          const nextIndex = selectedIdx < 0 ? 0 : (selectedIdx + 1) % cluster.properties.length;
          onSelectRef.current?.(cluster.properties[nextIndex].id);
        } else {
          onSelectRef.current?.(primary.id);
        }
      });
    }
  }, [engine, ready, validListings, selectedProperty, zoom, mode]);

  // Fit strictly to Panabo City's administrative border (or recenter lot in detail mode)
  const fitPanaboBorder = useCallback(() => {
    if (!ready) return;

    if (engine === "google-js" && gmapInstanceRef.current && gmapsNsRef.current) {
      const map = gmapInstanceRef.current;
      const gmaps = gmapsNsRef.current;
      if (
        mode === "detail" &&
        selectedProperty &&
        isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)
      ) {
        map.panTo(clampToPanaboBounds(selectedProperty.latitude, selectedProperty.longitude));
        map.setZoom(DETAIL_MAP_ZOOM);
        return;
      }
      const bounds = new gmaps.LatLngBounds();
      bounds.extend({ lat: PANABO_POLYGON_BOUNDS.south, lng: PANABO_POLYGON_BOUNDS.west });
      bounds.extend({ lat: PANABO_POLYGON_BOUNDS.north, lng: PANABO_POLYGON_BOUNDS.east });
      map.fitBounds(bounds, 14);
      return;
    }

    if (engine === "leaflet" && leafletMapRef.current && leafletNsRef.current) {
      const map = leafletMapRef.current;
      const L = leafletNsRef.current;
      if (
        mode === "detail" &&
        selectedProperty &&
        isValidCoordinate(selectedProperty.latitude, selectedProperty.longitude)
      ) {
        const pt = clampToPanaboBounds(selectedProperty.latitude, selectedProperty.longitude);
        map.flyTo([pt.lat, pt.lng], DETAIL_MAP_ZOOM, { duration: 0.45 });
        return;
      }
      const panaboBounds = L.latLngBounds(
        [PANABO_POLYGON_BOUNDS.south, PANABO_POLYGON_BOUNDS.west],
        [PANABO_POLYGON_BOUNDS.north, PANABO_POLYGON_BOUNDS.east],
      );
      map.setMinZoom(10.5);
      const targetZoom = map.getBoundsZoom(panaboBounds, false, L.point(28, 28));
      const lockedMin = computeLockedMinZoom(targetZoom);
      map.setMinZoom(lockedMin);
      setMinZoomLevel(lockedMin);
      map.flyToBounds(panaboBounds, { padding: [14, 14], duration: 0.45 });
    }
  }, [engine, ready, mode, selectedProperty]);

  const locateMe = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("GPS unavailable");
      return;
    }
    setLocating(true);
    setGpsStatus("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        if (!isValidCoordinate(latitude, longitude)) return;
        setUserGps({ lat: latitude, lng: longitude });

        if (!isPointInPanaboBounds(latitude, longitude)) {
          setGpsStatus("Outside Panabo border — map locked to city");
          return;
        }

        if (engine === "google-js" && gmapInstanceRef.current) {
          gmapInstanceRef.current.panTo({ lat: latitude, lng: longitude });
          gmapInstanceRef.current.setZoom(15);
          return;
        }
        if (engine === "leaflet" && leafletMapRef.current) {
          leafletMapRef.current.flyTo([latitude, longitude], 15, { duration: 0.5 });
        }
      },
      () => {
        setLocating(false);
        setGpsStatus("Location permission denied");
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [engine]);

  const toggleLayersThumbnail = useCallback(() => {
    setMapType((current) => (current === "street" ? "hybrid" : "street"));
  }, []);

  const placeUrl = buildGoogleMapsPlaceUrl(focusTarget.lat, focusTarget.lng);
  const directionsUrl = buildGoogleMapsDirectionsUrl(focusTarget.lat, focusTarget.lng);
  const streetViewUrl = buildGoogleMapsStreetViewUrl(focusTarget.lat, focusTarget.lng);
  const zoomDescriptor = zoom >= 17 ? "Street level" : zoom >= 14 ? "Barangay view" : "Panabo border";
  const isSatelliteLike = mapType === "satellite" || mapType === "hybrid";

  return (
    <div
      className={`gmap-shell gmap-ui-shell ${mode === "detail" ? "gmap-shell-detail" : ""} ${isFullscreen ? "gmap-shell-fullscreen" : ""}`}
    >
      <div
        ref={viewportRef}
        className={`gmap-viewport ${mapType === "street" ? "gmap-canvas-street" : "gmap-canvas-aerial"}`}
        style={!isFullscreen && height ? { height } : undefined}
      >
        <div
          ref={containerRef}
          className="gmap-canvas"
          aria-label="Interactive Google Maps style map locked inside Panabo City border"
        />

        {/* Google Maps UI — Top-Left Map / Hybrid / Satellite segmented bar */}
        <div className="gmap-ui-top-left">
          <div className="gmap-gm-segmented" role="group" aria-label="Map type">
            {(
              [
                { id: "street", label: "Map" },
                { id: "hybrid", label: "Hybrid" },
                { id: "satellite", label: "Satellite" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                className={`gmap-gm-seg-btn ${mapType === option.id ? "active" : ""}`}
                aria-pressed={mapType === option.id}
                onClick={() => setMapType(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Google Maps UI — Top-Right Fullscreen 40x40 elevated square */}
        {mode === "marketplace" && (
          <div className="gmap-ui-top-right">
            <button
              type="button"
              className="gmap-gm-sq-btn"
              aria-pressed={isFullscreen}
              onClick={() => setIsFullscreen((open) => !open)}
              title={isFullscreen ? "Exit fullscreen view" : "Toggle fullscreen view"}
              aria-label={isFullscreen ? "Exit fullscreen view" : "Toggle fullscreen view"}
            >
              {isFullscreen ? (
                <Minimize2 size={18} aria-hidden="true" />
              ) : (
                <Expand size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        )}

        {/* Google Maps UI — Bottom-Left Iconic Layers Thumbnail Switcher */}
        <div className="gmap-ui-bottom-left">
          <button
            type="button"
            className="gmap-layers-thumb"
            onClick={toggleLayersThumbnail}
            aria-label={
              isSatelliteLike ? "Switch to Street Map view" : "Switch to Satellite Hybrid view"
            }
            title={isSatelliteLike ? "Switch to Map view" : "Switch to Satellite view"}
            style={{
              backgroundImage: `url("${
                isSatelliteLike
                  ? LAYERS_THUMBNAIL_TILES.street
                  : LAYERS_THUMBNAIL_TILES.satellite
              }")`,
            }}
          >
            <span className="gmap-layers-thumb-scrim">
              <Layers size={12} aria-hidden="true" />
              <span>{isSatelliteLike ? "Map" : "Satellite"}</span>
            </span>
          </button>
        </div>

        {/* Google Maps UI — Bottom-Right Vertical Control Stack */}
        <div className="gmap-ui-bottom-right" role="toolbar" aria-label="Map navigation controls">
          {mode === "marketplace" && (
            <button
              type="button"
              className={`gmap-gm-sq-btn ${locating || userGps ? "active" : ""}`}
              aria-pressed={Boolean(userGps)}
              onClick={locateMe}
              disabled={locating}
              title="Show your location"
              aria-label="My location"
            >
              <Crosshair size={18} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="gmap-gm-sq-btn"
            onClick={fitPanaboBorder}
            title={mode === "detail" ? "Recenter on lot" : "Fit Panabo City border"}
            aria-label={mode === "detail" ? "Recenter on lot" : "Fit Panabo City border"}
          >
            <Compass size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`gmap-gm-sq-btn ${zoom >= 17 ? "active" : ""}`}
            aria-pressed={zoom >= 17}
            onClick={zoomToStreetLevel}
            title="Zoom to street level (z18)"
            aria-label="Zoom to street level"
          >
            <ZoomIn size={18} aria-hidden="true" />
          </button>
          <div className="gmap-zoom-stack" role="group" aria-label="Zoom controls">
            <button
              type="button"
              className="gmap-zoom-btn"
              onClick={handleZoomIn}
              disabled={!ready || zoom >= PANABO_MAX_ZOOM}
              title="Zoom in"
              aria-label="Zoom in"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
            <span className="gmap-zoom-divider" aria-hidden="true" />
            <button
              type="button"
              className="gmap-zoom-btn"
              onClick={handleZoomOut}
              disabled={!ready || zoom <= minZoomLevel + 0.01}
              title="Zoom out"
              aria-label="Zoom out"
            >
              <Minus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {!ready && (
          <div className="gmap-loading" role="status">
            <span className="spinner" />
            <span>Loading Panabo City map…</span>
          </div>
        )}
      </div>

      {/* Compact Cartographic Reference & External Google Maps Footer */}
      <div className="gmap-live-footer">
        <div className="gmap-live-location">
          <div className="gmap-live-street-row">
            <span className="gmap-live-pill">
              {engine === "google-js" ? "Google Maps" : "Panabo City"}
            </span>
            <strong className="gmap-live-street-name">
              <MapPin size={13} aria-hidden="true" />
              <span>{liveStreetLabel || focusTarget.address}</span>
            </strong>
          </div>
          <div className="gmap-live-meta-row" style={{ fontVariantNumeric: "tabular-nums" }}>
            <span className="gmap-status-coords">
              <Compass size={12} aria-hidden="true" />
              {focusTarget.lat.toFixed(4)}° N, {focusTarget.lng.toFixed(4)}° E
            </span>
            <span className="gmap-meta-sep" aria-hidden="true">·</span>
            <span>z{Number.isInteger(zoom) ? zoom : Number(zoom.toFixed(1))} {zoomDescriptor}</span>
            <span className="gmap-meta-sep" aria-hidden="true">·</span>
            <span>
              {validListings.length} {validListings.length === 1 ? "lot" : "lots"}
            </span>
            {distanceLabel && (
              <>
                <span className="gmap-meta-sep" aria-hidden="true">·</span>
                <span className="gmap-distance-tag">{distanceLabel}</span>
              </>
            )}
            {gpsStatus && (
              <>
                <span className="gmap-meta-sep" aria-hidden="true">·</span>
                <span className="gmap-gps-warn">{gpsStatus}</span>
              </>
            )}
          </div>
          {mode === "marketplace" && (
            <div className="gmap-legend-row" aria-label="Map legend">
              <span className="gmap-legend-item">
                <span className="gmap-legend-swatch gmap-legend-lot" aria-hidden="true" />
                Available lot
              </span>
              <span className="gmap-legend-item">
                <span className="gmap-legend-swatch gmap-legend-selected" aria-hidden="true" />
                Selected
              </span>
              <span className="gmap-legend-item">
                <span className="gmap-legend-swatch gmap-legend-cluster" aria-hidden="true" />
                Cluster
              </span>
              <span className="gmap-legend-item">
                <span className="gmap-legend-swatch gmap-legend-border" aria-hidden="true" />
                Panabo City border
              </span>
            </div>
          )}
        </div>

        <div className="gmap-footer-actions">
          <a
            className="gmap-action-btn"
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open Google Street View near this barangay reference"
          >
            <Eye size={13} aria-hidden="true" />
            <span>Street View</span>
          </a>
          <a
            className="gmap-action-btn"
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Get directions to this barangay area in Google Maps"
          >
            <Navigation size={13} aria-hidden="true" />
            <span>Directions</span>
          </a>
          <a
            className="gmap-action-btn gmap-action-accent"
            href={placeUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open barangay reference pin in Google Maps"
          >
            <ExternalLink size={13} aria-hidden="true" />
            <span>Google Maps</span>
          </a>
        </div>
      </div>
    </div>
  );
}
