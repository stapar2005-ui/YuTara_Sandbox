import type { MetadataRoute } from "next";
import { DEFAULT_SEO_DESCRIPTION } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YuTara — Panabo City Land Discovery & Marketplace",
    short_name: "YuTara",
    description: DEFAULT_SEO_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#f9f6f0",
    theme_color: "#5f7a23",
    lang: "en-PH",
    categories: ["real estate", "maps", "utilities"],
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: "/yutara-logo.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
