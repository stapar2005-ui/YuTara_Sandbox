export const YUTARA_SERVICE_AREA = {
  city: "Panabo City",
  province: "Davao del Norte",
  region: "Davao Region",
  country: "Philippines",
} as const;

export interface BarangayLocation {
  lat: number;
  lng: number;
  streetHint: string;
}

/**
 * Official 40 barangays of Panabo City, Davao del Norte (PSGC 112315000).
 * Coordinates represent approximate barangay-level reference anchors for
 * demo discovery only; exact lot boundaries require an official survey.
 */
export const PANABO_BARANGAY_COORDS: Record<string, BarangayLocation> = {
  "A.O. Floirendo": { lat: 7.397193, lng: 125.581546, streetHint: "Tadeco–Floirendo Road" },
  "Buenavista": { lat: 7.274714, lng: 125.59124, streetHint: "Buenavista Barangay Road" },
  "Cacao": { lat: 7.3079, lng: 125.607285, streetHint: "Cacao Farm-to-Market Road" },
  "Cagangohan": { lat: 7.285489, lng: 125.682449, streetHint: "Agriya / Pan-Philippine Hwy, Cagangohan" },
  "Consolacion": { lat: 7.316473, lng: 125.553659, streetHint: "Consolacion Barangay Road" },
  "Dapco": { lat: 7.35742, lng: 125.64318, streetHint: "Dapco Barangay Road" },
  "Datu Abdul Dadia": { lat: 7.3151, lng: 125.654726, streetHint: "Datu Abdul Dadia Main Road" },
  "Gredu": { lat: 7.296686, lng: 125.678726, streetHint: "Davao-Agusan National Hwy, Gredu" },
  "J.P. Laurel": { lat: 7.275166, lng: 125.669564, streetHint: "Pan-Philippine Highway (AH26), J.P. Laurel" },
  "Kasilak": { lat: 7.326506, lng: 125.594646, streetHint: "Kasilak Barangay Road" },
  "Katipunan": { lat: 7.301582, lng: 125.630992, streetHint: "Katipunan Barangay Road" },
  "Katualan": { lat: 7.234663, lng: 125.555395, streetHint: "Katualan Rural Road" },
  "Kauswagan": { lat: 7.309858, lng: 125.582676, streetHint: "Kauswagan Barangay Road" },
  "Kiotoy": { lat: 7.244279, lng: 125.607872, streetHint: "Kiotoy Access Road" },
  "Little Panay": { lat: 7.294969, lng: 125.648618, streetHint: "Little Panay Barangay Road" },
  "Lower Panaga": { lat: 7.446536, lng: 125.561524, streetHint: "Lower Panaga Road" },
  "Mabunao": { lat: 7.38184, lng: 125.56491, streetHint: "Mabunao Barangay Road" },
  "Maduao": { lat: 7.34912, lng: 125.68945, streetHint: "Maduao Barangay Road" },
  "Malativas": { lat: 7.294683, lng: 125.565426, streetHint: "Malativas Barangay Road" },
  "Manay": { lat: 7.346219, lng: 125.602795, streetHint: "Manay Main Road" },
  "Nanyo": { lat: 7.332554, lng: 125.638274, streetHint: "Nanyo Barangay Road" },
  "New Malaga": { lat: 7.344572, lng: 125.572453, streetHint: "New Malaga (Dalisay) Road" },
  "New Malitbog": { lat: 7.336152, lng: 125.616753, streetHint: "New Malitbog Barangay Road" },
  "New Pandan": { lat: 7.298925, lng: 125.685228, streetHint: "Lawaan Street, New Pandan" },
  "New Visayas": { lat: 7.293435, lng: 125.678378, streetHint: "National Highway, New Visayas" },
  "Quezon": { lat: 7.32495, lng: 125.67284, streetHint: "Quezon Barangay Road" },
  "Salvacion": { lat: 7.313926, lng: 125.686755, streetHint: "Purok 7, Davao-Agusan Hwy, Salvacion" },
  "San Francisco": { lat: 7.31136, lng: 125.678854, streetHint: "Bayabas, San Francisco" },
  "San Nicolas": { lat: 7.263502, lng: 125.617945, streetHint: "San Nicolas Barangay Road" },
  "San Pedro": { lat: 7.297151, lng: 125.709955, streetHint: "San Pedro Coastal Road" },
  "San Roque": { lat: 7.250367, lng: 125.549725, streetHint: "San Roque Barangay Road" },
  "San Vicente": { lat: 7.3088, lng: 125.7003, streetHint: "Purok 2, San Vicente" },
  "Santa Cruz": { lat: 7.22603, lng: 125.605232, streetHint: "Santa Cruz Barangay Road" },
  "Santo Niño": { lat: 7.306373, lng: 125.6898, streetHint: "Wharf Road, Santo Niño" },
  "Sindaton": { lat: 7.439608, lng: 125.584926, streetHint: "Sindaton Main Road" },
  "Southern Davao": { lat: 7.332159, lng: 125.657218, streetHint: "Southern Davao Access Road" },
  "Tagpore": { lat: 7.274015, lng: 125.624816, streetHint: "Tagpore Barangay Road" },
  "Tibungol": { lat: 7.401047, lng: 125.551564, streetHint: "Tibungol Farm Road" },
  "Upper Licanan": { lat: 7.36824, lng: 125.62912, streetHint: "Upper Licanan Barangay Road" },
  "Waterfall": { lat: 7.287786, lng: 125.584309, streetHint: "Waterfall Barangay Road" },
};

// Centralized list of all 40 official Panabo City barangays.
export const PANABO_BARANGAYS = [
  "A.O. Floirendo",
  "Buenavista",
  "Cacao",
  "Cagangohan",
  "Consolacion",
  "Dapco",
  "Datu Abdul Dadia",
  "Gredu",
  "J.P. Laurel",
  "Kasilak",
  "Katipunan",
  "Katualan",
  "Kauswagan",
  "Kiotoy",
  "Little Panay",
  "Lower Panaga",
  "Mabunao",
  "Maduao",
  "Malativas",
  "Manay",
  "Nanyo",
  "New Malaga",
  "New Malitbog",
  "New Pandan",
  "New Visayas",
  "Quezon",
  "Salvacion",
  "San Francisco",
  "San Nicolas",
  "San Pedro",
  "San Roque",
  "San Vicente",
  "Santa Cruz",
  "Santo Niño",
  "Sindaton",
  "Southern Davao",
  "Tagpore",
  "Tibungol",
  "Upper Licanan",
  "Waterfall",
] as const;

export type PanaboBarangay = (typeof PANABO_BARANGAYS)[number];

export function isOfficialPanaboBarangay(value: string): value is PanaboBarangay {
  return (PANABO_BARANGAYS as readonly string[]).includes(value);
}

export function getBarangayLocation(barangay: string): BarangayLocation {
  return (
    PANABO_BARANGAY_COORDS[barangay] ?? {
      lat: 7.3004,
      lng: 125.6826,
      streetHint: `${barangay}, Panabo City`,
    }
  );
}

export function formatBarangayAddress(barangay: string): string {
  const { streetHint } = getBarangayLocation(barangay);
  const lowerHint = streetHint.toLowerCase();
  const hasBarangay = lowerHint.includes(barangay.toLowerCase());
  const hasCity = lowerHint.includes(YUTARA_SERVICE_AREA.city.toLowerCase());
  if (hasBarangay && hasCity) return streetHint;
  if (hasBarangay) return `${streetHint}, ${YUTARA_SERVICE_AREA.city}`;
  if (hasCity) return streetHint;
  return `${streetHint}, ${barangay}, ${YUTARA_SERVICE_AREA.city}`;
}

/**
 * Generates an approximate illustrative rectangular area indicator centered at (lat, lng)
 * scaled roughly to the seller-reported area in square meters.
 * Not a legal cadastral parcel boundary; confirm exact boundaries with a licensed geodetic engineer.
 */
export function buildParcelFootprint(
  lat: number,
  lng: number,
  areaSqm: number,
  aspectRatio = 1.25,
): [number, number][] {
  const safeArea = Math.max(80, Math.min(50_000, Number.isFinite(areaSqm) ? areaSqm : 250));
  const widthMeters = Math.sqrt(safeArea * aspectRatio);
  const heightMeters = safeArea / widthMeters;
  const metersPerDegLat = 111_132;
  const metersPerDegLng = Math.max(10_000, 111_320 * Math.cos((lat * Math.PI) / 180));
  const halfLat = heightMeters / 2 / metersPerDegLat;
  const halfLng = widthMeters / 2 / metersPerDegLng;

  return [
    [Number((lat + halfLat).toFixed(6)), Number((lng - halfLng).toFixed(6))],
    [Number((lat + halfLat).toFixed(6)), Number((lng + halfLng).toFixed(6))],
    [Number((lat - halfLat).toFixed(6)), Number((lng + halfLng).toFixed(6))],
    [Number((lat - halfLat).toFixed(6)), Number((lng - halfLng).toFixed(6))],
  ];
}

export const isWithinServiceArea = (city: string, province: string) =>
  city === YUTARA_SERVICE_AREA.city && province === YUTARA_SERVICE_AREA.province;
