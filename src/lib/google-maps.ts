import type { MarketplaceProperty } from "./marketplace";

export const PANABO_CENTER = { lat: 7.308, lng: 125.684 } as const;
export const DEFAULT_MAP_ZOOM = 13;
export const DETAIL_MAP_ZOOM = 16;

export type GoogleMapTypeId = "hybrid" | "satellite" | "roadmap";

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

export const LIVE_TILE_LAYERS = {
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
    maxZoom: 19,
  },
  hybridLabels: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    attribution: "",
    maxZoom: 19,
  },
  hybridRoads: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
    attribution: "",
    maxZoom: 19,
  },
  roadmap: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Map data © Esri, HERE, Garmin, OpenStreetMap contributors",
    maxZoom: 19,
  },
} as const;

export function buildGoogleMapsEmbedUrl(
  lat: number,
  lng: number,
  mapType: GoogleMapTypeId = "hybrid",
  zoom: number = DETAIL_MAP_ZOOM,
): string {
  const safeLat = isValidCoordinate(lat, lng) ? lat : PANABO_CENTER.lat;
  const safeLng = isValidCoordinate(lat, lng) ? lng : PANABO_CENTER.lng;
  const safeZoom = Math.max(10, Math.min(20, Math.round(zoom)));
  const tParam = mapType === "roadmap" ? "m" : mapType === "satellite" ? "k" : "h";
  return `https://maps.google.com/maps?q=${safeLat.toFixed(6)},${safeLng.toFixed(6)}&t=${tParam}&z=${safeZoom}&ie=UTF8&iwloc=&output=embed`;
}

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
  // Degree threshold scales inversely with zoom (approx ~0.008 deg at z=13, ~0.001 deg at z=16).
  const threshold = clampedZoom >= 16 ? 0.0005 : 0.008 * Math.pow(2, 13 - clampedZoom);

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
      mapTypeId?: string;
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
    paths: LatLngLiteral[];
    strokeColor: string;
    strokeOpacity: number;
    strokeWeight: number;
    fillColor: string;
    fillOpacity: number;
    map: GoogleMapsMapInstance;
    clickable?: boolean;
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
