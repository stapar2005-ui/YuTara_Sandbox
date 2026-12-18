import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Services & Document Review",
  description:
    "Explore YuTara services for Panabo City buyers and sellers: property search, 4-document pre-publication review, site visits, progress tracking, and proposed software pricing.",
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
