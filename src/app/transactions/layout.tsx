import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Progress Tracking",
  description: "Track land transaction progress notes on YuTara.",
  path: "/transactions",
  noIndex: true,
});

export default function TransactionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
