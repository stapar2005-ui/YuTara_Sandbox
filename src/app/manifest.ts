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
        src: "/favicon-48x48.png",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "/favicon-96x96.png",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/yutara-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}
