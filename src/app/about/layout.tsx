import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About YuTara — Panabo City Land Discovery",
  description:
    "Learn how YuTara (Yuta ba? YuTara!) brings structured pre-publication document completeness review and transparent land discovery to Panabo City, Davao del Norte.",
  path: "/about",
  keywords: ["About YuTara", "YuTara mission", "Panabo City proptech"],
});

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
