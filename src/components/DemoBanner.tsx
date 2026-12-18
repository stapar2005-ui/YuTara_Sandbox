"use client";

import Link from "next/link";
import { Info } from "lucide-react";
import { SITE_IDENTITY } from "@/lib/site-config";

export function DemoBanner() {
  return (
    <div className="demo-global-banner" role="region" aria-label="Sandbox mode notice">
      <div className="demo-global-banner-inner">
        <span className="demo-global-banner-text">
          <Info size={14} aria-hidden="true" />
          <span>{SITE_IDENTITY.demoBannerText}</span>
        </span>
        <span className="demo-global-banner-links">
          <Link href="/privacy">Privacy</Link>
          <span aria-hidden="true">·</span>
          <Link href="/terms">Terms</Link>
        </span>
      </div>
    </div>
  );
}
