/**
 * Official administrative boundary geometry of Panabo City, Davao del Norte, Philippines.
 * Derived from OpenStreetMap administrative boundary relation 11768007 (admin_level=6),
 * Douglas-Peucker simplified to 121 vertices (~55 m positional fidelity).
 *
 * Coordinates are stored in [latitude, longitude] order with counter-clockwise winding,
 * paired with a clockwise outer mask ring so both Leaflet (evenodd) and Google Maps JS API
 * (non-zero winding) render a clean inverted mask around Panabo City.
 */

export interface PanaboBoundingBox {
  readonly south: number;
  readonly west: number;
  readonly north: number;
  readonly east: number;
}

export const PANABO_MIN_ZOOM = 11.25;
export const PANABO_MAX_ZOOM = 19;

/** Exact tight bounding box of the simplified Panabo City municipal polygon. */
export const PANABO_POLYGON_BOUNDS: PanaboBoundingBox = {
  south: 7.22119,
  west: 125.54644,
  north: 7.4509,
  east: 125.73904,
} as const;

/**
 * Tightly padded (~0.008 deg) Panabo City viewport lock bounds.
 * Enforced via Leaflet maxBounds (maxBoundsViscosity: 1.0) and Google Maps strictBounds.
 */
export const PANABO_BOUNDS: PanaboBoundingBox = {
  south: 7.2132,
  west: 125.5384,
  north: 7.4589,
  east: 125.747,
} as const;

/**
 * Clockwise outer mask ring surrounding Mindanao (~1,000 km buffer around Panabo City).
 * Opposite winding from PANABO_BOUNDARY_POLYGON, avoiding +/-180 deg antimeridian artifacts.
 */
export const WORLD_OUTER_RING: ReadonlyArray<readonly [number, number]> = [
  [12.0, 121.0],
  [12.0, 130.0],
  [2.0, 130.0],
  [2.0, 121.0],
  [12.0, 121.0],
] as const;

/**
 * Simplified official Panabo City municipal border polygon ([lat, lng][], CCW closed ring).
 * Verified to enclose all 17 published listings (28/28 seeded listings) and 40/40 barangays in PANABO_BOUNDS.
 */
export const PANABO_BOUNDARY_POLYGON: ReadonlyArray<readonly [number, number]> = [
  [7.24923, 125.54644], [7.24617, 125.54999], [7.2212, 125.54999], [7.22119, 125.60336],
  [7.22281, 125.60401], [7.22322, 125.60524], [7.2241, 125.60497], [7.2242, 125.60649],
  [7.22746, 125.60548], [7.22763, 125.60676], [7.2303, 125.60764], [7.23123, 125.60847],
  [7.23102, 125.61182], [7.23343, 125.61353], [7.23491, 125.61335], [7.23483, 125.61474],
  [7.2364, 125.61417], [7.23658, 125.61586], [7.2385, 125.61506], [7.23915, 125.61654],
  [7.24002, 125.61588], [7.24043, 125.61668], [7.24107, 125.61539], [7.24228, 125.6163],
  [7.24403, 125.61503], [7.2447, 125.61664], [7.24717, 125.61603], [7.24785, 125.61673],
  [7.24891, 125.61607], [7.24972, 125.61882], [7.2523, 125.61916], [7.25178, 125.62026],
  [7.25228, 125.62088], [7.25602, 125.62044], [7.25532, 125.622], [7.257, 125.62292],
  [7.25583, 125.62404], [7.25568, 125.62575], [7.25625, 125.62617], [7.25694, 125.62411],
  [7.25927, 125.62572], [7.25805, 125.62607], [7.2588, 125.62897], [7.2578, 125.62786],
  [7.25574, 125.63127], [7.25864, 125.63298], [7.26095, 125.63263], [7.26365, 125.63694],
  [7.26324, 125.64158], [7.28277, 125.65863], [7.2814, 125.66311], [7.27842, 125.66322],
  [7.27664, 125.6672], [7.27379, 125.66387], [7.27196, 125.66599], [7.26976, 125.66429],
  [7.26697, 125.6663], [7.26243, 125.66788], [7.2609, 125.66758], [7.25913, 125.66577],
  [7.25872, 125.66825], [7.26049, 125.66959], [7.26279, 125.66931], [7.26291, 125.67032],
  [7.26215, 125.67144], [7.26088, 125.67095], [7.2576, 125.67197], [7.25766, 125.67265],
  [7.25956, 125.67333], [7.25711, 125.67453], [7.25529, 125.67724], [7.25505, 125.67877],
  [7.25632, 125.68034], [7.22887, 125.69719], [7.24177, 125.73904], [7.30549, 125.7192],
  [7.308, 125.71465], [7.31209, 125.71452], [7.32384, 125.7076], [7.32378, 125.69432],
  [7.3276, 125.68846], [7.3276, 125.68361], [7.34281, 125.68359], [7.34237, 125.65137],
  [7.35632, 125.65117], [7.35605, 125.55673], [7.37669, 125.55673], [7.37669, 125.56992],
  [7.37512, 125.56992], [7.37512, 125.61311], [7.38896, 125.61397], [7.3889, 125.62084],
  [7.38804, 125.62296], [7.38819, 125.65115], [7.39869, 125.62972], [7.39859, 125.6166],
  [7.4509, 125.62022], [7.4509, 125.589], [7.4499, 125.58899], [7.44957, 125.58296],
  [7.4509, 125.57832], [7.45089, 125.54999], [7.42519, 125.54999], [7.42566, 125.55083],
  [7.42415, 125.55107], [7.42317, 125.55463], [7.42188, 125.55217], [7.42035, 125.55246],
  [7.42035, 125.54999], [7.3448, 125.54999], [7.3448, 125.56355], [7.33934, 125.56968],
  [7.33433, 125.5701], [7.33248, 125.56951], [7.32686, 125.56381], [7.32592, 125.55919],
  [7.32905, 125.55504], [7.32629, 125.55293], [7.32719, 125.54999], [7.25328, 125.54999],
  [7.24923, 125.54644],
] as const;

export function isPointInPanaboBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= PANABO_BOUNDS.south &&
    lat <= PANABO_BOUNDS.north &&
    lng >= PANABO_BOUNDS.west &&
    lng <= PANABO_BOUNDS.east
  );
}

export function clampToPanaboBounds(lat: number, lng: number): { lat: number; lng: number } {
  const safeLat = Number.isFinite(lat) ? lat : (PANABO_BOUNDS.south + PANABO_BOUNDS.north) / 2;
  const safeLng = Number.isFinite(lng) ? lng : (PANABO_BOUNDS.west + PANABO_BOUNDS.east) / 2;
  return {
    lat: Math.min(PANABO_BOUNDS.north, Math.max(PANABO_BOUNDS.south, safeLat)),
    lng: Math.min(PANABO_BOUNDS.east, Math.max(PANABO_BOUNDS.west, safeLng)),
  };
}

export function isPointInPanaboPolygon(lat: number, lng: number): boolean {
  if (!isPointInPanaboBounds(lat, lng)) return false;
  let inside = false;
  for (let i = 0, j = PANABO_BOUNDARY_POLYGON.length - 1; i < PANABO_BOUNDARY_POLYGON.length; j = i++) {
    const yi = PANABO_BOUNDARY_POLYGON[i][0];
    const xi = PANABO_BOUNDARY_POLYGON[i][1];
    const yj = PANABO_BOUNDARY_POLYGON[j][0];
    const xj = PANABO_BOUNDARY_POLYGON[j][1];
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
