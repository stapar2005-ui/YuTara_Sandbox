import type { Metadata } from "next";
import Script from "next/script";
import { DemoBanner } from "@/components/DemoBanner";
import { buildRootMetadata, buildSiteJsonLd } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = buildRootMetadata();

export default function RootLayout({ children }: LayoutProps<"/">) {
  const structuredData = buildSiteJsonLd();

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('yutara-theme')==='dark'){document.documentElement.dataset.theme='dark'}}catch(e){}`,
          }}
        />
        <DemoBanner />
        {children}
      </body>
    </html>
  );
}
