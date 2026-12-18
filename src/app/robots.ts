import type { MetadataRoute } from "next";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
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
