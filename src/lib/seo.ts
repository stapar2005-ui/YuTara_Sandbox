import type { Metadata } from "next";
import { SITE_IDENTITY } from "./site-config";
import type { MarketplaceProperty } from "./marketplace";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://yutara.xyz"
).replace(/\/+$/, "");

export const DEFAULT_SEO_TITLE =
  "YuTara — Panabo City Land Discovery & Marketplace";

export const DEFAULT_SEO_DESCRIPTION =
  "YuTara (Yuta ba? YuTara!) — find and compare land in Panabo City, Davao del Norte. Browse barangay maps, property details, and document review status.";

export const CORE_SEO_KEYWORDS = [
  "YuTara",
  "Yutara",
  "Yuta ba YuTara",
  "YuTara Panabo",
  "YuTara land marketplace",
  "Panabo City land",
  "Panabo City land discovery",
  "Panabo City real estate",
  "Davao del Norte land listings",
  "Panabo barangay land map",
  "land document review Panabo City",
] as const;

export function absoluteUrl(path = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized === "/" ? SITE_URL : `${SITE_URL}${normalized}`;
}

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  keywords?: readonly string[];
  noIndex?: boolean;
  canonicalPath?: string;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  noIndex = false,
  canonicalPath,
}: PageMetadataInput): Metadata {
  const canonical = canonicalPath ?? path;
  const fullTitle = title.includes("YuTara") ? title : `${title} | YuTara`;

  return {
    title,
    description,
    keywords: keywords ? [...CORE_SEO_KEYWORDS, ...keywords] : [...CORE_SEO_KEYWORDS],
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      locale: "en_PH",
      url: absoluteUrl(canonical),
      siteName: SITE_IDENTITY.brandName,
      title: fullTitle,
      description,
      images: [
        {
          url: absoluteUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: "YuTara — Panabo City Land Discovery & Marketplace",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [absoluteUrl("/twitter-image")],
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
  };
}

export function buildRootMetadata(): Metadata {
  const googleVerification =
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;
  const bingVerification =
    process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION?.trim() || undefined;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: DEFAULT_SEO_TITLE,
      template: "%s | YuTara",
    },
    description: DEFAULT_SEO_DESCRIPTION,
    applicationName: SITE_IDENTITY.brandName,
    keywords: [...CORE_SEO_KEYWORDS],
    authors: [{ name: "YuTara", url: SITE_URL }],
    creator: "YuTara",
    publisher: "YuTara",
    category: "Real Estate & Land Discovery",
    alternates: {
      canonical: "/",
    },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
        { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/yutara-icon.svg", type: "image/svg+xml" },
        { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      ],
      shortcut: [
        { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      ],
      apple: [
        { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      ],
    },
    openGraph: {
      type: "website",
      locale: "en_PH",
      url: SITE_URL,
      siteName: SITE_IDENTITY.brandName,
      title: DEFAULT_SEO_TITLE,
      description: DEFAULT_SEO_DESCRIPTION,
      images: [
        {
          url: absoluteUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: "YuTara — Panabo City Land Discovery & Marketplace",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: DEFAULT_SEO_TITLE,
      description: DEFAULT_SEO_DESCRIPTION,
      images: [absoluteUrl("/twitter-image")],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    verification:
      googleVerification || bingVerification
        ? {
            google: googleVerification,
            other: bingVerification
              ? { "msvalidate.01": bingVerification }
              : undefined,
          }
        : undefined,
  };
}

export function buildSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_IDENTITY.brandName,
        alternateName: [
          "Yutara",
          "YuTara Panabo",
          "YuTara Land Marketplace",
          SITE_IDENTITY.tagline,
        ],
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/icon-512.png"),
          width: 512,
          height: 512,
        },
        description: SITE_IDENTITY.serviceDescription,
        areaServed: {
          "@type": "City",
          name: "Panabo City",
          containedInPlace: {
            "@type": "AdministrativeArea",
            name: "Davao del Norte",
            containedInPlace: {
              "@type": "Country",
              name: "Philippines",
            },
          },
        },
        sameAs: ["https://github.com/stapar2005-ui/YuTara_Sandbox"],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_IDENTITY.brandName,
        alternateName: [
          "Yutara",
          "YuTara Panabo",
          SITE_IDENTITY.tagline,
        ],
        description: DEFAULT_SEO_DESCRIPTION,
        inLanguage: "en-PH",
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/?view=marketplace&q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function buildListingJsonLd(listing: MarketplaceProperty) {
  const listingUrl = absoluteUrl(`/marketplace/${listing.id}`);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "YuTara Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Panabo City Map",
            item: absoluteUrl("/marketplace/map"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: `${listing.title} — Barangay ${listing.barangay}`,
            item: listingUrl,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": `${listingUrl}#webpage`,
        url: listingUrl,
        name: `${listing.title} — Barangay ${listing.barangay}, Panabo City | YuTara`,
        description: `${listing.propertyType} sample lot (${listing.area.toLocaleString("en-PH")} sqm) in Barangay ${listing.barangay}, Panabo City on YuTara. Demo sandbox record; confirm official records with government offices.`,
        isPartOf: {
          "@id": `${SITE_URL}/#website`,
        },
        about: {
          "@type": "Place",
          name: `Barangay ${listing.barangay}, Panabo City`,
          address: {
            "@type": "PostalAddress",
            addressLocality: listing.city,
            addressRegion: listing.province,
            addressCountry: "PH",
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: listing.latitude,
            longitude: listing.longitude,
          },
        },
      },
    ],
  };
}
