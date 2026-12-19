import type { MetadataRoute } from "next";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: ["Googlebot-Image", "Google Favicon"],
        allow: [
          "/",
          "/favicon.ico",
          "/favicon-48x48.png",
          "/favicon-96x96.png",
          "/icon-192.png",
          "/icon-512.png",
          "/apple-touch-icon.png",
          "/yutara-icon.svg",
          "/yutara-logo.svg",
          "/opengraph-image",
        ],
      },
      {
        userAgent: "*",
        allow: [
          "/",
          "/marketplace/map",
          "/marketplace/",
          "/about",
          "/services",
          "/contact",
          "/privacy",
          "/terms",
        ],
        disallow: [
          "/api/",
          "/agency",
          "/dashboard",
          "/profile",
          "/inquiries",
          "/bookings",
          "/saved-lands",
          "/notifications",
          "/transactions",
          "/reservation/",
          "/login",
          "/register",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}
