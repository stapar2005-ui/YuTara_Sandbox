import type { Metadata } from "next";
import Script from "next/script";
import { DemoBanner } from "@/components/DemoBanner";
import { SITE_IDENTITY } from "@/lib/site-config";
import "./globals.css";

export const metadata: Metadata = {
  title: "YuTara | Panabo City Land Discovery Sandbox",
  description: SITE_IDENTITY.serviceDescription,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body>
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
