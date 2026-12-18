import {
  buildParcelFootprint,
  formatBarangayAddress,
  getBarangayLocation,
  PANABO_BARANGAYS,
  YUTARA_SERVICE_AREA,
} from "./yutara-config";
import {
  createEmptyDocumentChecklist,
  createReviewedDemoChecklist,
  isListingPubliclyVisible,
  type ListingDocumentRecord,
  type ListingWorkflowStatus,
  type OwnershipCapacity,
} from "./listing-workflow";

export type ListingStatus =
  | "OPEN_FOR_OFFERS"
  | "BOOKING_REQUESTED"
  | "RESERVED"
  | "CLOSED"
  | "SOLD"
  | "TERMINATED";

export type RoadAccess =
  | "BARANGAY_ROAD"
  | "NATIONAL_ROAD"
  | "PRIVATE_ROAD"
  | "NONE_SPECIFIED";

export type MarketplaceProperty = {
  id: number;
  version?: number;
  title: string;
  description: string;
  propertyType: string;
  type: string;
  price: number;
  area: number;
  barangay: string;
  city: string;
  province: string;
  region: string;
  country: string;
  generalAddress: string;
  latitude: number;
  longitude: number;
  parcelBoundary?: [number, number][];
  roadAccess: RoadAccess;
  utilities?: string;
  listingStatus: ListingStatus;
  workflowStatus?: ListingWorkflowStatus;
  documentReviewLabel?: string;
  documentChecklistSummary?: {
    totalRequired: number;
    reviewedCount: number;
    missingCount: number;
    summaryText: string;
  };
  ownershipCapacity?: OwnershipCapacity;
  authorityReference?: string;
  ownershipDeclared?: boolean;
  discrepancyFlags?: string[];
  correctionSummary?: string;
  suspensionReason?: string;
  documents?: ListingDocumentRecord[];
  promoted?: boolean;
  isSyntheticDemo?: boolean;
  seller: string;
  sellerEmail?: string;
  image: string;
  imagePosition?: string;
  imageLabel?: string;
  promotionUntil?: string;
  promotionDays?: number;
  terminationReason?: string;
  terminatedBy?: string;
  terminatedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  approvedAt?: string;
  publishedAt?: string;
};

export type Property = MarketplaceProperty;

export const roadAccessLabel: Record<RoadAccess, string> = {
  BARANGAY_ROAD: "Accessible from Barangay Road",
  NATIONAL_ROAD: "Accessible from National Road",
  PRIVATE_ROAD: "Private road access",
  NONE_SPECIFIED: "Road access not specified",
};

export const getListingStatus = (property: MarketplaceProperty): ListingStatus =>
  property.listingStatus || "OPEN_FOR_OFFERS";

export const getWorkflowStatus = (
  property: MarketplaceProperty,
): ListingWorkflowStatus => {
  if (property.workflowStatus) return property.workflowStatus;
  const legacy = getListingStatus(property);
  if (legacy === "OPEN_FOR_OFFERS") return "PUBLISHED";
  if (legacy === "TERMINATED") return "SUSPENDED";
  if (legacy === "CLOSED" || legacy === "SOLD") return "ARCHIVED";
  return "PENDING_REVIEW";
};

export const isActiveListing = (property: MarketplaceProperty): boolean =>
  isListingPubliclyVisible({ workflowStatus: getWorkflowStatus(property) }) &&
  getListingStatus(property) === "OPEN_FOR_OFFERS";

export const isBookableListing = (property: MarketplaceProperty): boolean =>
  isActiveListing(property);

export const isPromotionActive = (property: MarketplaceProperty): boolean => {
  if (!isActiveListing(property)) return false;
  if (!property.promoted) return false;
  if (!property.promotionUntil) return true;
  return new Date(property.promotionUntil).getTime() > Date.now();
};

export const formatMoney = (value: number): string =>
  `₱${new Intl.NumberFormat("en-PH").format(value)}`;

export const money = formatMoney;

const rawBaseProperties = [
  {
    id: 1,
    title: "Quiet family lot near the city center",
    type: "Residential",
    barangay: "San Vicente",
    price: 2500000,
    area: 200,
    status: "PUBLISHED" as ListingWorkflowStatus,
    promoted: true,
    seller: "Maya Santos (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Water line and electric line reported nearby",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
    imagePosition: "center",
    description:
      "Synthetic demo residential lot in a Panabo neighborhood. Seller-reported details for sandbox evaluation only.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 2,
    title: "Productive coconut land with road access",
    type: "Agricultural",
    barangay: "Cagangohan",
    price: 3900000,
    area: 1800,
    status: "PUBLISHED" as ListingWorkflowStatus,
    seller: "Lio Navarro (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Barangay electric post along access road",
    image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic demo agricultural lot with road frontage in Cagangohan. Seller-reported details for sandbox evaluation only.",
    roadAccess: "NATIONAL_ROAD" as RoadAccess,
  },
  {
    id: 3,
    title: "Corner parcel for a neighborhood shop",
    type: "Commercial",
    barangay: "Gredu",
    price: 5200000,
    area: 350,
    status: "PUBLISHED" as ListingWorkflowStatus,
    promoted: true,
    seller: "Celia Ramos (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Power, water, and drainage reported along road",
    image: "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic demo corner commercial lot positioned in Gredu. Confirm zoning and title with local offices.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 4,
    title: "Family lot in a quiet neighborhood",
    type: "Residential",
    barangay: "New Pandan",
    price: 1800000,
    area: 160,
    status: "ARCHIVED" as ListingWorkflowStatus,
    seller: "Noah Villanueva (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Water and power lines nearby",
    image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80",
    description:
      "Archived synthetic residential demo listing in New Pandan.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 5,
    title: "Open farm land with creek access",
    type: "Agricultural",
    barangay: "Kasilak",
    price: 2850000,
    area: 2500,
    status: "ARCHIVED" as ListingWorkflowStatus,
    seller: "Rina Dela Cruz (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Natural irrigation nearby",
    image: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1200&q=80",
    description:
      "Archived synthetic agricultural demo listing in Kasilak.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 6,
    title: "Warehouse-ready lot near the highway",
    type: "Commercial",
    barangay: "A.O. Floirendo",
    price: 7600000,
    area: 900,
    status: "SUSPENDED" as ListingWorkflowStatus,
    seller: "Eli Mercado (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Three-phase power reported along highway",
    image: "https://images.unsplash.com/photo-1565610222536-ef125c59da2e?auto=format&fit=crop&w=1200&q=80",
    description:
      "Suspended synthetic listing awaiting updated tax clearance documentation.",
    roadAccess: "NATIONAL_ROAD" as RoadAccess,
  },
  {
    id: 7,
    title: "Garden lot for a modern home",
    type: "Residential",
    barangay: "San Pedro",
    price: 3100000,
    area: 280,
    status: "UNDER_REVIEW" as ListingWorkflowStatus,
    seller: "Amara Reyes (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Barangay water connection nearby",
    image: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic residential draft currently under simulated document review — private until approved.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 8,
    title: "Flat field beside a barangay road",
    type: "Agricultural",
    barangay: "Katipunan",
    price: 2100000,
    area: 1400,
    status: "NEEDS_CORRECTION" as ListingWorkflowStatus,
    seller: "Tomas Flores (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Rural road access, utilities pending",
    image: "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic agricultural draft awaiting missing land title and tax clearance placeholders.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 9,
    title: "Small office site in a growing district",
    type: "Commercial",
    barangay: "J.P. Laurel",
    price: 8300000,
    area: 420,
    status: "PUBLISHED" as ListingWorkflowStatus,
    seller: "Mara Lim (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Highway power, water, and fiber access reported",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic commercial demo site near Pan-Philippine Highway in J.P. Laurel.",
    roadAccess: "NATIONAL_ROAD" as RoadAccess,
  },
  {
    id: 10,
    title: "Eco-retreat parcel with bamboo grove",
    type: "Agricultural",
    barangay: "Waterfall",
    price: 3400000,
    area: 1900,
    status: "ARCHIVED" as ListingWorkflowStatus,
    seller: "Ira Bautista (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Private road access reported",
    image: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80",
    description:
      "Archived synthetic agricultural demo parcel in Waterfall.",
    roadAccess: "PRIVATE_ROAD" as RoadAccess,
  },
  {
    id: 11,
    title: "Starter lot close to local schools",
    type: "Residential",
    barangay: "New Pandan",
    price: 1950000,
    area: 180,
    status: "PUBLISHED" as ListingWorkflowStatus,
    seller: "Nico Dizon (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Water and electricity reported available",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic demo residential lot in New Pandan within reach of schools and local services.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 12,
    title: "Wide farm parcel for mixed crops",
    type: "Agricultural",
    barangay: "San Francisco",
    price: 4700000,
    area: 3200,
    status: "ARCHIVED" as ListingWorkflowStatus,
    seller: "Jessa Cruz (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Barangay access road",
    image: "https://images.unsplash.com/photo-1492496913980-501348b61469?auto=format&fit=crop&w=1200&q=80",
    description:
      "Archived synthetic agricultural demo listing in San Francisco.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 13,
    title: "Visible roadside commercial lot",
    type: "Commercial",
    barangay: "New Malaga",
    price: 6400000,
    area: 500,
    status: "PUBLISHED" as ListingWorkflowStatus,
    seller: "Rafi Torres (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Roadside electric line and water connection nearby",
    image: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic demo commercial lot along New Malaga road for sandbox comparison.",
    roadAccess: "NATIONAL_ROAD" as RoadAccess,
  },
  {
    id: 14,
    title: "Road-access lot for warehouse or trade",
    type: "Commercial",
    barangay: "Mabunao",
    price: 5900000,
    area: 1100,
    status: "SUSPENDED" as ListingWorkflowStatus,
    seller: "Tina Valdez (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Access road reported",
    image: "https://images.unsplash.com/photo-1586528116493-da8b7e4a7c2b?auto=format&fit=crop&w=1200&q=80",
    description:
      "Suspended synthetic listing removed from public marketplace pending document review.",
    roadAccess: "NATIONAL_ROAD" as RoadAccess,
  },
  {
    id: 15,
    title: "Residential lot with open views",
    type: "Residential",
    barangay: "San Roque",
    price: 2750000,
    area: 240,
    status: "PUBLISHED" as ListingWorkflowStatus,
    promoted: true,
    seller: "Lara Gomez (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Water and electricity reported nearby",
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic residential demo lot in San Roque with quiet barangay road access.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 16,
    title: "Orchard parcel near farm roads",
    type: "Agricultural",
    barangay: "Cacao",
    price: 3600000,
    area: 2200,
    status: "ARCHIVED" as ListingWorkflowStatus,
    seller: "Pia Santiago (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Farm road access reported",
    image: "https://images.unsplash.com/photo-1464221315629-4d42f6b9f5f0?auto=format&fit=crop&w=1200&q=80",
    description:
      "Archived synthetic agricultural demo parcel in Cacao.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 17,
    title: "Compact lot for a local storefront",
    type: "Commercial",
    barangay: "New Malitbog",
    price: 4250000,
    area: 300,
    status: "PENDING_REVIEW" as ListingWorkflowStatus,
    seller: "Berto Lim (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Barangay electric post reported nearby",
    image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic commercial draft awaiting completeness review of submitted sample records.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 18,
    title: "Open parcel for storage use",
    type: "Commercial",
    barangay: "Lower Panaga",
    price: 6800000,
    area: 1250,
    status: "REJECTED" as ListingWorkflowStatus,
    seller: "Cora Medina (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Private access road",
    image: "https://images.unsplash.com/photo-1565793298595-6a879b1d9492?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic listing rejected during simulated document completeness check.",
    roadAccess: "PRIVATE_ROAD" as RoadAccess,
  },
  {
    id: 19,
    title: "Small homestead parcel",
    type: "Residential",
    barangay: "Buenavista",
    price: 2200000,
    area: 700,
    status: "PUBLISHED" as ListingWorkflowStatus,
    seller: "Nena Flores (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Barangay water and power access reported",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic residential homestead demo parcel in Buenavista.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
  {
    id: 20,
    title: "Well-positioned family property",
    type: "Residential",
    barangay: "Santa Cruz",
    price: 2950000,
    area: 210,
    status: "PUBLISHED" as ListingWorkflowStatus,
    seller: "Miko Reyes (Sample Seller)",
    sellerEmail: "seller@yutara.com",
    utilities: "Power and water nearby",
    image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80",
    description:
      "Synthetic residential demo lot in Santa Cruz, Panabo City.",
    roadAccess: "BARANGAY_ROAD" as RoadAccess,
  },
];

// 8 additional published synthetic sample listings so total published seeded demo inventory = 17
const additionalPublishedSeeds = [
  { id: 21, title: "Sunlit family parcel in Datu Abdul Dadia", type: "Residential", barangay: "Datu Abdul Dadia", price: 2625000, area: 225, promoted: false, roadAccess: "BARANGAY_ROAD" as RoadAccess, image: rawBaseProperties[0].image, seller: "Maya Santos (Sample Seller)" },
  { id: 22, title: "Harvest-ready farm lot in Salvacion", type: "Agricultural", barangay: "Salvacion", price: 4150000, area: 1850, promoted: false, roadAccess: "NATIONAL_ROAD" as RoadAccess, image: rawBaseProperties[1].image, seller: "Lio Navarro (Sample Seller)" },
  { id: 23, title: "Neighborhood trade site in New Visayas", type: "Commercial", barangay: "New Visayas", price: 5575000, area: 425, promoted: true, roadAccess: "NATIONAL_ROAD" as RoadAccess, image: rawBaseProperties[2].image, seller: "Celia Ramos (Sample Seller)" },
  { id: 24, title: "Quiet garden property in San Francisco", type: "Residential", barangay: "San Francisco", price: 2300000, area: 260, promoted: false, roadAccess: "BARANGAY_ROAD" as RoadAccess, image: rawBaseProperties[3].image, seller: "Noah Villanueva (Sample Seller)" },
  { id: 25, title: "Mixed-crop farm lot in Manay", type: "Agricultural", barangay: "Manay", price: 3475000, area: 2625, promoted: false, roadAccess: "BARANGAY_ROAD" as RoadAccess, image: rawBaseProperties[4].image, seller: "Rina Dela Cruz (Sample Seller)" },
  { id: 26, title: "Roadside commercial parcel in Santo Niño", type: "Commercial", barangay: "Santo Niño", price: 6150000, area: 480, promoted: false, roadAccess: "NATIONAL_ROAD" as RoadAccess, image: rawBaseProperties[8].image, seller: "Mara Lim (Sample Seller)" },
  { id: 27, title: "Family residence lot in Southern Davao", type: "Residential", barangay: "Southern Davao", price: 2450000, area: 240, promoted: false, roadAccess: "BARANGAY_ROAD" as RoadAccess, image: rawBaseProperties[10].image, seller: "Nico Dizon (Sample Seller)" },
  { id: 28, title: "Agricultural lot with road access in Nanyo", type: "Agricultural", barangay: "Nanyo", price: 3180000, area: 2100, promoted: false, roadAccess: "BARANGAY_ROAD" as RoadAccess, image: rawBaseProperties[11].image, seller: "Jessa Cruz (Sample Seller)" },
].map((item) => ({
  ...item,
  status: "PUBLISHED" as ListingWorkflowStatus,
  sellerEmail: "seller@yutara.com",
  utilities: "Water and electricity reported near barangay road",
  description: `Synthetic demo ${item.type.toLowerCase()} listing in Barangay ${item.barangay}, Panabo City. Sample record for sandbox discovery only.`,
}));

const allRawProperties = [...rawBaseProperties, ...additionalPublishedSeeds];

// Track per-barangay occurrence so multiple sample pins in one barangay remain cleanly distinguishable.
const barangaySlotCounter = new Map<string, number>();

export const MARKETPLACE_PROPERTIES: MarketplaceProperty[] = allRawProperties.map(
  (prop) => {
    const workflowStatus: ListingWorkflowStatus = prop.status;
    const listingStatus: ListingStatus =
      workflowStatus === "PUBLISHED"
        ? "OPEN_FOR_OFFERS"
        : workflowStatus === "SUSPENDED" || workflowStatus === "REJECTED"
          ? "TERMINATED"
          : workflowStatus === "ARCHIVED"
            ? "CLOSED"
            : "CLOSED";

    const verifiedLoc = getBarangayLocation(prop.barangay);
    const slotIndex = barangaySlotCounter.get(prop.barangay) ?? 0;
    barangaySlotCounter.set(prop.barangay, slotIndex + 1);
    const offsetLat =
      slotIndex === 0
        ? 0
        : (slotIndex % 2 === 1 ? 1 : -1) * 0.00075 * Math.ceil(slotIndex / 2);
    const offsetLng =
      slotIndex === 0
        ? 0
        : (slotIndex % 3 === 1 ? 1 : -1) * 0.00075 * Math.ceil(slotIndex / 2);
    const latitude = Number((verifiedLoc.lat + offsetLat).toFixed(6));
    const longitude = Number((verifiedLoc.lng + offsetLng).toFixed(6));

    // Build realistic synthetic demo document checklists by status
    let documents: ListingDocumentRecord[];
    if (workflowStatus === "PUBLISHED" || workflowStatus === "ARCHIVED") {
      documents = createReviewedDemoChecklist();
    } else if (workflowStatus === "UNDER_REVIEW") {
      // 1 reviewed, 1 submitted, 2 missing -> demonstrably incomplete!
      documents = createEmptyDocumentChecklist().map((doc) => {
        if (doc.key === "seller_id") {
          return {
            ...doc,
            status: "REVIEWED",
            fileName: "sample-seller-id-placeholder.pdf",
            mimeType: "application/pdf",
            fileSizeBytes: 98_000,
            version: 1,
            uploadedAt: "2026-03-04T09:00:00.000Z",
            uploadedBy: "seller@yutara.com",
            reviewedAt: "2026-03-05T10:30:00.000Z",
            reviewedBy: "agency.officer@yutara.com",
            reviewerNote: "Sample placeholder checked (Demo).",
          };
        }
        if (doc.key === "ownership_authority") {
          return {
            ...doc,
            status: "SUBMITTED",
            fileName: "sample-authority-placeholder.pdf",
            mimeType: "application/pdf",
            fileSizeBytes: 112_000,
            version: 1,
            uploadedAt: "2026-03-04T09:05:00.000Z",
            uploadedBy: "seller@yutara.com",
          };
        }
        return doc;
      });
    } else if (workflowStatus === "PENDING_REVIEW") {
      // All 4 sample placeholders uploaded, awaiting reviewer inspection (uploading alone does NOT approve)
      documents = createEmptyDocumentChecklist().map((doc) => ({
        ...doc,
        status: "SUBMITTED",
        fileName: `sample-${doc.key}-placeholder.pdf`,
        mimeType: "application/pdf",
        fileSizeBytes: 105_000,
        version: 1,
        uploadedAt: "2026-03-06T08:15:00.000Z",
        uploadedBy: "seller@yutara.com",
      }));
    } else if (workflowStatus === "NEEDS_CORRECTION") {
      documents = createEmptyDocumentChecklist().map((doc) => {
        if (doc.key === "land_title") {
          return {
            ...doc,
            status: "NEEDS_CORRECTION",
            fileName: "sample-title-blurry-placeholder.pdf",
            mimeType: "application/pdf",
            fileSizeBytes: 84_000,
            version: 1,
            uploadedAt: "2026-03-03T11:00:00.000Z",
            uploadedBy: "seller@yutara.com",
            reviewedAt: "2026-03-04T14:00:00.000Z",
            reviewedBy: "agency.officer@yutara.com",
            reviewerNote:
              "Demo correction request: upload a clearer sample title placeholder and attach missing tax clearance.",
          };
        }
        if (doc.key === "seller_id") {
          return {
            ...doc,
            status: "REVIEWED",
            fileName: "sample-seller-id-placeholder.pdf",
            mimeType: "application/pdf",
            fileSizeBytes: 91_000,
            version: 1,
            uploadedAt: "2026-03-03T11:00:00.000Z",
            uploadedBy: "seller@yutara.com",
            reviewedAt: "2026-03-04T14:00:00.000Z",
            reviewedBy: "agency.officer@yutara.com",
          };
        }
        return doc;
      });
    } else {
      documents = createEmptyDocumentChecklist();
    }

    return {
      id: prop.id,
      version: 1,
      title: prop.title,
      description: prop.description,
      propertyType: prop.type,
      type: prop.type,
      price: prop.price,
      area: prop.area,
      barangay: prop.barangay,
      city: YUTARA_SERVICE_AREA.city,
      province: YUTARA_SERVICE_AREA.province,
      region: YUTARA_SERVICE_AREA.region,
      country: YUTARA_SERVICE_AREA.country,
      generalAddress: formatBarangayAddress(prop.barangay),
      latitude,
      longitude,
      parcelBoundary: buildParcelFootprint(latitude, longitude, prop.area),
      roadAccess: prop.roadAccess || "BARANGAY_ROAD",
      utilities: prop.utilities,
      listingStatus,
      workflowStatus,
      documentReviewLabel:
        workflowStatus === "PUBLISHED" ? "Demo document review" : undefined,
      ownershipCapacity: "REGISTERED_OWNER",
      ownershipDeclared: true,
      discrepancyFlags:
        workflowStatus === "NEEDS_CORRECTION"
          ? ["Missing property tax clearance placeholder"]
          : [],
      correctionSummary:
        workflowStatus === "NEEDS_CORRECTION"
          ? "Please upload a clearer sample land title record and attach the missing tax declaration/clearance placeholder."
          : undefined,
      suspensionReason:
        workflowStatus === "SUSPENDED"
          ? "Suspended pending updated tax clearance record (Demo)."
          : workflowStatus === "REJECTED"
            ? "Rejected during demo completeness check due to incomplete ownership records."
            : undefined,
      documents,
      promoted: Boolean(prop.promoted) && workflowStatus === "PUBLISHED",
      isSyntheticDemo: true,
      seller: prop.seller,
      sellerEmail: prop.sellerEmail || "seller@yutara.com",
      image: prop.image,
      imagePosition: (prop as { imagePosition?: string }).imagePosition || "center",
      imageLabel: "Illustrative demo photo",
      createdAt: "2026-03-01T08:00:00.000Z",
      updatedAt: "2026-03-05T08:00:00.000Z",
      approvedAt: workflowStatus === "PUBLISHED" ? "2026-03-01T08:00:00.000Z" : undefined,
      publishedAt: workflowStatus === "PUBLISHED" ? "2026-03-01T08:00:00.000Z" : undefined,
    };
  },
);

export const activeProperties: MarketplaceProperty[] = MARKETPLACE_PROPERTIES.filter(
  (property) => isActiveListing(property),
);

export const SUPPORTED_BARANGAY_COUNT = PANABO_BARANGAYS.length;

export function getProperty(id: string | number): MarketplaceProperty | undefined {
  const numericId = Number(id);
  return MARKETPLACE_PROPERTIES.find((property) => property.id === numericId);
}

export function getInitialProperties(): MarketplaceProperty[] {
  return MARKETPLACE_PROPERTIES.map((item) => ({
    ...item,
    documents: item.documents ? item.documents.map((d) => ({ ...d })) : undefined,
    discrepancyFlags: item.discrepancyFlags ? [...item.discrepancyFlags] : [],
  }));
}
