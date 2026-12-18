import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Reviewer Workspace",
  description: "Internal document completeness review workspace on YuTara.",
  path: "/agency",
  noIndex: true,
});

export default function AgencyRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
