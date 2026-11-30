import type { Metadata } from "next";
import { Lora } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-editorial",
  display: "swap",
});

export const metadata: Metadata = {
  title: "YuTara — Panabo City's Digital Land Marketplace",
  description:
    "Explore land properties in Panabo City, compare important details, and discover opportunities through one centralized platform. Yuta ba? YuTara!",
  icons: {
    icon: "/yutara-logo.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={lora.variable}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('yutara-theme')==='dark'){document.documentElement.dataset.theme='dark'}}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
