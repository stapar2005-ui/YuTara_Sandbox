"use client";

import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { YuTaraLogo } from "./YuTaraLogo";
import { SITE_IDENTITY } from "@/lib/site-config";

export function CheckoutNav() {
  return (
    <header className="topbar checkout-topbar">
      <div className="container nav">
        <Link className="brand" href="/">
          <YuTaraLogo priority />
        </Link>
        <span className="checkout-badge">
          <Info size={14} /> {SITE_IDENTITY.simulationNoPaymentNotice}
        </span>
        <div className="nav-actions">
          <Link className="button button-ghost" href="/marketplace">
            <ArrowLeft size={15} /> Back to Marketplace
          </Link>
        </div>
      </div>
    </header>
  );
}
