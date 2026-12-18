import type { MetadataRoute } from "next";
import { activeProperties, getWorkflowStatus } from "@/lib/marketplace";
import { isListingPubliclyVisible } from "@/lib/listing-workflow";
import { absoluteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: absoluteUrl("/marketplace/map"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/services"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/contact"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const publishedListings: MetadataRoute.Sitemap = activeProperties
    .filter((property) =>
      isListingPubliclyVisible({ workflowStatus: getWorkflowStatus(property) }),
    )
    .map((property) => ({
      url: absoluteUrl(`/marketplace/${property.id}`),
      lastModified: property.updatedAt ? new Date(property.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.75,
    }));

  return [...staticRoutes, ...publishedListings];
}
