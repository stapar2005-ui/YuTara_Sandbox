import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Saved Properties",
  description: "Your saved Panabo City land listings on YuTara.",
  path: "/saved-lands",
  noIndex: true,
});

export default function SavedLandsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
