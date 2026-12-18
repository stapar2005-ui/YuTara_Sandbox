import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Panabo City Land Map View",
  description:
    "Explore Panabo City residential, agricultural, and commercial land listings across 40 barangays on YuTara's interactive street and satellite map.",
  path: "/marketplace/map",
  keywords: [
    "YuTara map",
    "Panabo City land map",
    "Davao del Norte parcel map",
    "Panabo barangays map",
  ],
});

export default function MarketplaceMapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
