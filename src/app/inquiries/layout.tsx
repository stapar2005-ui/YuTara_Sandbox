import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Inquiries",
  description: "Buyer and seller inquiries on YuTara.",
  path: "/inquiries",
  noIndex: true,
});

export default function InquiriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
