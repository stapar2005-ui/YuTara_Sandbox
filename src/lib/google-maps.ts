import type { MarketplaceProperty } from "./marketplace";

export const PANABO_CENTER = { lat: 7.3004, lng: 125.6826 } as const;
export const DEFAULT_MAP_ZOOM = 13;
export const DETAIL_MAP_ZOOM = 17;
export const STREET_LEVEL_ZOOM = 18;

export type GoogleMapTypeId = "street" | "hybrid" | "satellite";

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface GeoCluster {
  id: string;
  center: LatLngLiteral;
  properties: MarketplaceProperty[];
}

export interface CoordinateBounds {
  north: number;
  south: number;
  east: number;
  west: number;
  center: LatLngLiteral;
}

export function getGoogleMapsApiKey(): string {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  return typeof key === "string" ? key.trim() : "";
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function toGoogleMapTypeId(layer: GoogleMapTypeId): "roadmap" | "hybrid" | "satellite" {
  return layer === "street" ? "roadmap" : layer;
}

export function formatCompactPrice(price: number): string {
  if (!Number.isFinite(price) || price < 0) return "₱0";
  if (price >= 1_000_000) {
    const millions = price / 1_000_000;
    const rounded = millions >= 10
      ? Math.round(millions * 10) / 10
      : Math.round(millions * 100) / 100;
    return `₱${rounded}M`;
  }
  if (price >= 1_000) {
    return `₱${Math.round(price / 1_000)}K`;
  }
  return `₱${Math.round(price)}`;
}

export function haversineDistanceKm(a: LatLngLiteral, b: LatLngLiteral): number {
  if (!isValidCoordinate(a.lat, a.lng) || !isValidCoordinate(b.lat, b.lng)) {
    return 0;
  }
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return "";
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000))} m away`;
  }
  return `${km.toFixed(1)} km away`;
}

export function buildGoogleMapsPlaceUrl(lat: number, lng: number): string {
  const safeLat = isValidCoordinate(lat, lng) ? lat : PANABO_CENTER.lat;
  const safeLng = isValidCoordinate(lat, lng) ? lng : PANABO_CENTER.lng;
  return `https://www.google.com/maps/search/?api=1&query=${safeLat.toFixed(6)},${safeLng.toFixed(6)}`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  const safeLat = isValidCoordinate(lat, lng) ? lat : PANABO_CENTER.lat;
  const safeLng = isValidCoordinate(lat, lng) ? lng : PANABO_CENTER.lng;
  return `https://www.google.com/maps/dir/?api=1&destination=${safeLat.toFixed(6)},${safeLng.toFixed(6)}`;
}

export function buildGoogleMapsStreetViewUrl(lat: number, lng: number): string {
  const safeLat = isValidCoordinate(lat, lng) ? lat : PANABO_CENTER.lat;
  const safeLng = isValidCoordinate(lat, lng) ? lng : PANABO_CENTER.lng;
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${safeLat.toFixed(6)},${safeLng.toFixed(6)}`;
}

export function buildGoogleMapsEmbedUrl(
  lat: number,
  lng: number,
  mapType: GoogleMapTypeId = "hybrid",
  zoom: number = DETAIL_MAP_ZOOM,
): string {
  const safeLat = isValidCoordinate(lat, lng) ? lat : PANABO_CENTER.lat;
  const safeLng = isValidCoordinate(lat, lng) ? lng : PANABO_CENTER.lng;
  const safeZoom = Math.max(10, Math.min(20, Math.round(zoom)));
  const tParam = mapType === "street" ? "m" : mapType === "satellite" ? "k" : "h";
  return `https://maps.google.com/maps?q=${safeLat.toFixed(6)},${safeLng.toFixed(6)}&t=${tParam}&z=${safeZoom}&ie=UTF8&iwloc=&output=embed`;
}

// Verified native zoom ceilings across all 40 Panabo City barangays & Davao del Norte:
// - Humanitarian OpenStreetMap (HOT) serves clean, Google-Maps-style light cartography
//   (no noisy topo peak triangles, no API-key watermarks) natively through z19 citywide.
// - Standard OSM serves natively through z19 as an automatic street fallback.
// - Esri World_Imagery serves 60cm aerial tiles through z18 citywide (z19 returns
//   "Map data not yet available" placeholders across 20+ barangays incl. Santo Niño).
// - Esri World_Transportation and World_Boundaries_and_Places serve Panabo City
//   natively through z17 (z18+ are outside regional tile coverage).
// Keeping maxZoom: 19 with accurate maxNativeZoom lets Leaflet smoothly upscale
// native tiles at street-level zoom without ever requesting missing Esri zoom levels.
export const LIVE_TILE_LAYERS = {
  street: {
    url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors, HOT",
    maxZoom: 19,
    maxNativeZoom: 19,
  },
  streetFallback: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19,
    maxNativeZoom: 19,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
    maxZoom: 19,
    maxNativeZoom: 18,
  },
  hybridLabels: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attribution: "",
    maxZoom: 19,
    maxNativeZoom: 17,
  },
  hybridRoads: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
    attribution: "",
    maxZoom: 19,
    maxNativeZoom: 17,
  },
} as const;

// Real Panabo City z14 tiles used inside the Google Maps bottom-left Layers preview square
export const LAYERS_THUMBNAIL_TILES = {
  satellite:
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/14/7858/13911",
  street: "https://a.tile.openstreetmap.fr/hot/14/13911/7858.png",
} as const;

export function computeCoordinateBounds(
  points: ReadonlyArray<LatLngLiteral>,
): CoordinateBounds | null {
  const valid = points.filter((p) => isValidCoordinate(p.lat, p.lng));
  if (valid.length === 0) return null;
  let north = -90;
  let south = 90;
  let east = -180;
  let west = 180;
  for (const pt of valid) {
    if (pt.lat > north) north = pt.lat;
    if (pt.lat < south) south = pt.lat;
    if (pt.lng > east) east = pt.lng;
    if (pt.lng < west) west = pt.lng;
  }
  return {
    north,
    south,
    east,
    west,
    center: {
      lat: (north + south) / 2,
      lng: (east + west) / 2,
    },
  };
}

/**
 * Deterministically cluster listings that would visually overlap at a given zoom level.
 * At zoom >= 16, only identical/near-identical coordinates cluster.
 */
export function clusterPropertiesByDistance(
  properties: ReadonlyArray<MarketplaceProperty>,
  zoom: number,
): GeoCluster[] {
  const valid = properties.filter((p) => isValidCoordinate(p.latitude, p.longitude));
  const clampedZoom = Math.max(8, Math.min(20, zoom));
  const threshold = clampedZoom >= 16 ? 0.0004 : 0.01 * Math.pow(2, 13 - clampedZoom);

  const clusters: GeoCluster[] = [];
  for (const property of valid) {
    const existing = clusters.find(
      (c) =>
        Math.abs(c.center.lat - property.latitude) < threshold &&
        Math.abs(c.center.lng - property.longitude) < threshold,
    );
    if (existing) {
      existing.properties.push(property);
      const count = existing.properties.length;
      existing.center = {
        lat: existing.properties.reduce((sum, p) => sum + p.latitude, 0) / count,
        lng: existing.properties.reduce((sum, p) => sum + p.longitude, 0) / count,
      };
    } else {
      clusters.push({
        id: `cluster-${property.id}`,
        center: { lat: property.latitude, lng: property.longitude },
        properties: [property],
      });
    }
  }
  return clusters;
}

// Lightweight session cache for live reverse-geocoded street names
const reverseGeocodeCache = new Map<string, string>();

export async function reverseGeocodeStreet(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<string | null> {
  if (!isValidCoordinate(lat, lng)) return null;
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = reverseGeocodeCache.get(key);
  if (cached) return cached;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=17&addressdetails=1&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}`;
    const res = await fetch(url, {
      signal: signal ?? AbortSignal.timeout(4500),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      address?: {
        road?: string;
        neighbourhood?: string;
        quarter?: string;
        suburb?: string;
        village?: string;
        city?: string;
        town?: string;
      };
    };
    const addr = data.address;
    if (!addr) return null;
    const parts = [
      addr.road,
      addr.quarter || addr.neighbourhood,
      addr.suburb || addr.village,
      addr.city || addr.town,
    ].filter((part, idx, arr): part is string => Boolean(part) && arr.indexOf(part) === idx);
    if (parts.length === 0) return null;
    const formatted = parts.slice(0, 3).join(", ");
    reverseGeocodeCache.set(key, formatted);
    return formatted;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Typed lightweight Google Maps JavaScript API loader (no extra npm packages)
// ---------------------------------------------------------------------------

export interface GoogleMapsLatLng {
  lat(): number;
  lng(): number;
}

export interface GoogleMapsPoint {
  x: number;
  y: number;
}

export interface GoogleMapsProjection {
  fromLatLngToDivPixel(latLng: GoogleMapsLatLng | LatLngLiteral): GoogleMapsPoint | null;
}

export interface GoogleMapsPanes {
  overlayMouseTarget: HTMLElement;
}

export interface GoogleMapsOverlayViewInstance {
  setMap(map: GoogleMapsMapInstance | null): void;
  getPanes(): GoogleMapsPanes | null;
  getProjection(): GoogleMapsProjection | null;
  onAdd(): void;
  draw(): void;
  onRemove(): void;
}

export interface GoogleMapsLatLngBoundsInstance {
  extend(point: LatLngLiteral): void;
}

export interface GoogleMapsPolygonInstance {
  setMap(map: GoogleMapsMapInstance | null): void;
  setOptions?(options: Record<string, unknown>): void;
}

export interface GoogleMapsListener {
  remove(): void;
}

export interface GoogleMapsMapInstance {
  setCenter(latLng: LatLngLiteral): void;
  panTo(latLng: LatLngLiteral): void;
  setZoom(zoom: number): void;
  getZoom(): number | undefined;
  setMapTypeId(mapTypeId: string): void;
  fitBounds(bounds: GoogleMapsLatLngBoundsInstance, padding?: number): void;
  addListener(eventName: string, handler: () => void): GoogleMapsListener;
}

export interface GoogleMapsNamespace {
  Map: new (
    container: HTMLElement,
    options: {
      center: LatLngLiteral;
      zoom: number;
      minZoom?: number;
      maxZoom?: number;
      restriction?: {
        latLngBounds: {
          north: number;
          south: number;
          east: number;
          west: number;
        };
        strictBounds?: boolean;
      };
      mapTypeId?: string;
      disableDefaultUI?: boolean;
      mapTypeControl?: boolean;
      streetViewControl?: boolean;
      fullscreenControl?: boolean;
      zoomControl?: boolean;
      gestureHandling?: "cooperative" | "greedy" | "auto" | "none";
      clickableIcons?: boolean;
    },
  ) => GoogleMapsMapInstance;
  LatLng: new (lat: number, lng: number) => GoogleMapsLatLng;
  LatLngBounds: new () => GoogleMapsLatLngBoundsInstance;
  Polygon: new (options: {
    paths: LatLngLiteral[] | LatLngLiteral[][];
    strokeColor: string;
    strokeOpacity: number;
    strokeWeight: number;
    fillColor: string;
    fillOpacity: number;
    map: GoogleMapsMapInstance;
    clickable?: boolean;
    zIndex?: number;
  }) => GoogleMapsPolygonInstance;
  OverlayView: new () => GoogleMapsOverlayViewInstance;
}

declare global {
  interface Window {
    google?: {
      maps?: GoogleMapsNamespace;
    };
    gm_authFailure?: () => void;
    __yutaraGmapsInit?: () => void;
  }
}

let loadPromise: Promise<GoogleMapsNamespace> | null = null;
let loadedKey: string | null = null;
let authFailed = false;
const authFailureListeners = new Set<() => void>();

export function hasGoogleMapsAuthFailed(): boolean {
  return authFailed;
}

export function subscribeGoogleMapsAuthFailure(listener: () => void): () => void {
  authFailureListeners.add(listener);
  return () => {
    authFailureListeners.delete(listener);
  };
}

export function loadGoogleMapsApi(apiKey: string): Promise<GoogleMapsNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps can only load in the browser."));
  }
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return Promise.reject(new Error("Missing NEXT_PUBLIC_GOOGLE_MAPS_API_KEY."));
  }
  if (authFailed) {
    return Promise.reject(new Error("Google Maps API key authentication failed."));
  }
  if (window.google?.maps?.Map && loadedKey === trimmedKey) {
    return Promise.resolve(window.google.maps);
  }
  if (loadPromise && loadedKey === trimmedKey) {
    return loadPromise;
  }

  loadedKey = trimmedKey;
  const previousAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    authFailed = true;
    loadPromise = null;
    authFailureListeners.forEach((fn) => fn());
    if (typeof previousAuthFailure === "function") {
      previousAuthFailure();
    }
  };

  loadPromise = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      loadPromise = null;
      reject(new Error("Timed out loading Google Maps JavaScript API."));
    }, 12000);

    window.__yutaraGmapsInit = () => {
      window.clearTimeout(timeoutId);
      if (authFailed) {
        reject(new Error("Google Maps API key authentication failed."));
        return;
      }
      if (window.google?.maps?.Map) {
        resolve(window.google.maps);
      } else {
        loadPromise = null;
        reject(new Error("Google Maps loaded without google.maps.Map."));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-yutara-gmaps="true"]',
    );
    if (existingScript) {
      if (window.google?.maps?.Map) {
        window.clearTimeout(timeoutId);
        resolve(window.google.maps);
      }
      return;
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(trimmedKey)}&v=weekly&loading=async&callback=__yutaraGmapsInit`;
    script.async = true;
    script.defer = true;
    script.dataset.yutaraGmaps = "true";
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      loadPromise = null;
      reject(new Error("Failed to load Google Maps script. Check network or API key."));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}
