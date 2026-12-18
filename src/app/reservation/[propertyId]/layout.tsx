import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Site Visit Request",
  description: "Non-binding site visit request on YuTara.",
  path: "/reservation",
  noIndex: true,
});

export default function ReservationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
