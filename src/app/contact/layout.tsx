import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact YuTara",
  description:
    "Send an inquiry or feedback to the YuTara Panabo City land discovery team in Davao del Norte, Philippines.",
  path: "/contact",
  keywords: ["Contact YuTara", "YuTara Panabo City"],
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
