import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Services & Document Review",
  description:
    "Explore YuTara's 100% free Panabo City land listing services: property search, 4-document pre-publication review, live barangay map, site visits, and progress tracking.",
  path: "/services",
  keywords: [
    "YuTara services",
    "land document review Panabo",
    "Panabo property site visits",
  ],
});

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
