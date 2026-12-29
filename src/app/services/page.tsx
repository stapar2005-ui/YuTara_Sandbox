"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  FileCheck2,
  Map,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { Reveal } from "@/components/Reveal";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import {
  CORE_SERVICES,
  FREE_LISTING_PILLARS,
  SITE_IDENTITY,
} from "@/lib/site-config";

function ServiceIcon({ id }: { id: string }) {
  switch (id) {
    case "find-properties":
      return <Search size={20} />;
    case "document-review":
      return <FileCheck2 size={20} />;
    case "site-visits":
      return <CalendarDays size={20} />;
    case "progress-tracking":
      return <Activity size={20} />;
    case "account-setup":
      return <UserCheck size={20} />;
    default:
      return <Map size={20} />;
  }
}

export default function ServicesPage() {
  const [session, setSession] = useState<DemoUser | null>(null);

  useEffect(() => {
    void syncServerSession().then(setSession);
  }, []);

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">Services · 100% Free Listing Site</div>
              <h1>Tools for clear Panabo land discovery.</h1>
              <p>{SITE_IDENTITY.serviceDescription}</p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} /> Free to List &amp; Browse
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <div className="services-grid">
            {CORE_SERVICES.map((service, index) => (
              <Reveal key={service.id} delay={index * 45}>
                <div className="card yt-service-card" id={service.id}>
                  <div className="card-body">
                    <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                      <ServiceIcon id={service.id} />
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.summary}</p>
                    <Link href={service.href} className="button-link yt-card-link">
                      Open {service.title.toLowerCase()} <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={90}>
            <div id="free-listing" className="yt-free-banner">
              <div className="yt-free-banner-head">
                <span className="yt-free-pill">
                  <Sparkles size={13} aria-hidden="true" /> 100% Free Listing Site
                </span>
                <h2>List and discover Panabo City land for ₱0.</h2>
                <p>
                  YuTara does not charge listing fees, paid boost tiers,
                  subscription plans, or percentage commissions. Every buyer and
                  seller gets full access to transparent Panabo City land
                  discovery at zero cost.
                </p>
              </div>

              <div className="yt-free-pillars">
                {FREE_LISTING_PILLARS.map((pillar) => (
                  <article key={pillar.id} className="yt-free-pillar-card">
                    <span className="yt-free-pillar-badge">
                      <CheckCircle2 size={14} aria-hidden="true" /> {pillar.badge}
                    </span>
                    <h3>{pillar.title}</h3>
                    <p>{pillar.summary}</p>
                  </article>
                ))}
              </div>

              <div className="yt-free-banner-actions">
                <Link href={session ? "/?view=seller" : "/register"} className="btn btn-primary">
                  List Your Land Free <ArrowRight size={15} />
                </Link>
                <Link href="/marketplace/map" className="btn btn-ghost">
                  <Compass size={15} /> Explore Live Map
                </Link>
              </div>
            </div>
          </Reveal>

          <div style={{ marginTop: "2rem" }}>
            <DocumentDisclaimer />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
