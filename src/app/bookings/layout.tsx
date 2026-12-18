import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Site Visit Requests",
  description: "Manage YuTara site visit requests.",
  path: "/bookings",
  noIndex: true,
});

export default function BookingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
