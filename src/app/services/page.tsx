"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CalendarCheck,
  FileSearch,
  Info,
  Landmark,
  MapPin,
  Search,
  UserCog,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

type ServiceScope = "implemented" | "partner";

const SERVICES: Array<{
  icon: typeof Search;
  title: string;
  scope: ServiceScope;
  scopeLabel: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
}> = [
  {
    icon: Search,
    title: "Find Properties",
    scope: "implemented",
    scopeLabel: "Implemented Prototype Feature",
    description:
      "Discover residential, agricultural, commercial, and industrial land listings across Panabo City with filters for barangay, price, and lot area.",
    ctaLabel: "Explore Marketplace",
    href: "/marketplace",
    image: "/images/services/service-find-properties.jpg",
  },
  {
    icon: FileSearch,
    title: "Document Review",
    scope: "partner",
    scopeLabel: "Proposed Partner Service",
    description:
      "Organize available seller-shared property documents and identify title or tax items requiring independent verification by licensed professionals.",
    ctaLabel: "Inspect Sample Listing",
    href: "/marketplace/1",
    image: "/images/services/service-document-checking.jpg",
  },
  {
    icon: CalendarCheck,
    title: "Property Site Visits",
    scope: "implemented",
    scopeLabel: "Implemented Prototype Feature",
    description:
      "Submit inquiries about possible property visits directly from listing pages and coordinate viewing requests through your account.",
    ctaLabel: "Browse Lots to Visit",
    href: "/marketplace",
    image: "/images/services/service-site-visits.jpg",
  },
  {
    icon: Landmark,
    title: "Transaction Assistance",
    scope: "partner",
    scopeLabel: "Proposed Partner Service",
    description:
      "Present a clear overview of proposed land transaction milestones designed for future execution alongside licensed brokers and real estate partners.",
    ctaLabel: "See Our Approach",
    href: "/about",
    image: "/images/services/service-transaction-assistance.jpg",
  },
  {
    icon: UserCog,
    title: "Account Management",
    scope: "implemented",
    scopeLabel: "Implemented Prototype Feature",
    description:
      "Provide an organized user-account experience for saving properties, submitting draft listings, and tracking buyer-seller inquiries.",
    ctaLabel: "Create an Account",
    href: "/register",
    image: "/images/services/service-account-verification.jpg",
  },
  {
    icon: MapPin,
    title: "Property Information",
    scope: "implemented",
    scopeLabel: "Implemented Prototype Feature",
    description:
      "Help users understand key parcel details including asking price per square meter, road access notes, and approximate barangay location.",
    ctaLabel: "Ask the YuTara Team",
    href: "/contact",
    image: "/images/services/service-property-advice.jpg",
  },
];

export default function ServicesPage() {
  const [session, setSession] = useState<DemoUser | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSession(getStoredSession()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <section className="page-hero fade-up">
        <div className="topo-pattern" aria-hidden="true" />
        <div className="container">
          <div className="page-hero-inner">
            <div className="eyebrow">YuTara Digital Land Services</div>
            <h1 className="page-hero-title">
              Structured Tools &amp; Proposed Land Services
            </h1>
            <p className="page-hero-lead">
              Explore what is currently working inside the YuTara student
              prototype alongside proposed partner-assisted workflows designed
              for real-world real estate collaboration in Panabo City.
            </p>
            <div className="services-scope-legend">
              <span className="badge badge-green">
                Implemented Prototype Feature
              </span>
              <span className="badge badge-olive">
                Proposed Partner Service (Requires Real-World Partners)
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="svc-grid">
            {SERVICES.map((service) => {
              const isPartner = service.scope === "partner";
              return (
                <article
                  key={service.title}
                  className={`svc-card fade-up ${isPartner ? "svc-card-partner" : ""}`}
                >
                  <div className="svc-card-media">
                    <Image
                      src={service.image}
                      alt={service.title}
                      width={420}
                      height={220}
                      unoptimized
                    />
                    <span
                      className={`svc-card-status badge ${isPartner ? "badge-olive" : "badge-green"}`}
                    >
                      {service.scopeLabel}
                    </span>
                  </div>
                  <div className="svc-card-body">
                    <div className="svc-card-title-row">
                      <span className="svc-icon-circle" aria-hidden="true">
                        <service.icon size={18} />
                      </span>
                      <h3>{service.title}</h3>
                    </div>
                    <p>{service.description}</p>
                    <Link
                      href={service.href}
                      className={`svc-pill-cta ${isPartner ? "svc-pill-cta-secondary" : ""}`}
                    >
                      {service.ctaLabel} <ArrowRight size={14} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="notice-banner notice-banner-cream">
            <div className="notice-banner-head">
              <Info size={20} />
              <h3>Prototype Scope &amp; Real-World Partner Disclaimer</h3>
            </div>
            <p>
              YuTara is currently a student-developed PropTech prototype from
              Davao del Norte State College. YuTara does{" "}
              <strong>not</strong> independently perform official Registry of
              Deeds or LRA title verification, direct government database
              searches, official identity certification, or live escrow/payment
              processing. Document review and transaction assistance represent
              proposed workflows requiring collaboration with licensed real
              estate brokers, legal professionals, and relevant government
              offices.
            </p>
            <div className="notice-banner-actions">
              <Link href="/marketplace" className="btn btn-primary">
                Explore Marketplace <ArrowRight size={16} />
              </Link>
              <Link href="/contact" className="btn btn-outline">
                Contact the YuTara Team
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="public-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand-row">
              <YuTaraLogo variant="light" />
              <span className="footer-brand-text">YuTara</span>
            </div>
            <div className="footer-slogan">Yuta ba? YuTara!</div>
            <p className="footer-description">
              A student-developed digital land marketplace prototype from Davao
              del Norte State College, focused on clearer property discovery in
              Panabo City.
            </p>
          </div>
          <div>
            <div className="footer-heading">Navigation</div>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/marketplace">Marketplace</Link></li>
              <li><Link href="/services">Services</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Platform Scope</div>
            <ul className="footer-links">
              <li><Link href="/marketplace">Find Properties</Link></li>
              <li><Link href="/services">Document Review</Link></li>
              <li><Link href="/services">Property Site Visits</Link></li>
              <li><Link href="/services">Transaction Assistance</Link></li>
              <li><Link href="/register">Account Management</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Contact Us</div>
            <ul className="footer-links">
              <li>
                Davao del Norte State College, Panabo City, Davao del Norte,
                Philippines
              </li>
              <li>
                <a href="mailto:YutaraPanabo@gmail.com">
                  YutaraPanabo@gmail.com
                </a>
              </li>
              <li>
                <a href="tel:+639510891896">0951 089 1896</a>
              </li>
            </ul>
            <div className="footer-social">
              <a
                href="https://yutarasandbox.vercel.app/"
                target="_blank"
                rel="noreferrer"
              >
                Website
              </a>
              <Link href="/contact">Send Inquiry</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-bottom-text">
            © 2026 YuTara • Davao del Norte State College, Panabo City, Davao
            del Norte.
          </span>
          <span className="footer-bottom-text">
            Student PropTech prototype — not an official government title
            verification registry.
          </span>
        </div>
      </footer>
    </div>
  );
}
