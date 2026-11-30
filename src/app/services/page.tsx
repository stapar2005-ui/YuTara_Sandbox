"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CalendarCheck,
  FileCheck2,
  Landmark,
  MessageSquare,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

const SERVICES = [
  {
    icon: Search,
    title: "Find Properties",
    description:
      "Browse screened residential, commercial, and farm lots across Panabo City barangays.",
    ctaLabel: "Browse Marketplace",
    href: "/marketplace",
    image: "/images/services/service-find-properties.jpg",
  },
  {
    icon: FileCheck2,
    title: "Document Checking",
    description:
      "Pre-listing review of Transfer Certificate of Title (TCT), tax declarations, and lot boundaries.",
    ctaLabel: "See How It Works",
    href: "/about",
    image: "/images/services/service-document-checking.jpg",
  },
  {
    icon: CalendarCheck,
    title: "Site Visits",
    description:
      "Schedule guided on-site inspections directly with landowners and local Panabo coordinators.",
    ctaLabel: "Schedule a Visit",
    href: "/marketplace",
    image: "/images/services/service-site-visits.jpg",
  },
  {
    icon: UserCheck,
    title: "Account Verification",
    description:
      "4-step ID screening for buyers and landowners to keep the marketplace accountable.",
    ctaLabel: "Verify Account",
    href: "/register",
    image: "/images/services/service-account-verification.jpg",
  },
  {
    icon: Landmark,
    title: "Transaction Assistance",
    description:
      "Affiliated agency coordination for escrow recording, signing, and title transfer milestones.",
    ctaLabel: "Start Reservation",
    href: "/marketplace",
    image: "/images/services/service-transaction-assistance.jpg",
  },
  {
    icon: MessageSquare,
    title: "Property Advice",
    description:
      "Ask our Panabo City desk about barangay road access, listing preparation, or transfer steps.",
    ctaLabel: "Contact Our Team",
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
    <div className="app-shell services-page-canvas">
      <AppNav session={session} />

      <section className="page-hero fade-up">
        <div className="container">
          <div className="page-hero-inner">
            <div className="eyebrow">What We Do</div>
            <h1 className="page-hero-title">Services Offered</h1>
            <p className="page-hero-lead">
              A complete suite of Panabo City property services built to make
              land discovery, verification, site visits, and title transfer
              clear and reliable.
            </p>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="svc-grid">
            {SERVICES.map((service) => (
              <article key={service.title} className="svc-card fade-up">
                <div className="svc-card-copy">
                  <span className="svc-icon-circle" aria-hidden="true">
                    <service.icon size={20} />
                  </span>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <Link href={service.href} className="svc-pill-cta">
                    {service.ctaLabel} <ArrowRight size={13} />
                  </Link>
                </div>
                <div className="svc-art" aria-hidden="true">
                  <Image
                    src={service.image}
                    alt=""
                    width={240}
                    height={240}
                    unoptimized
                  />
                </div>
              </article>
            ))}
          </div>

          <div className="notice-banner">
            <div className="notice-banner-head">
              <Sparkles size={20} />
              <h3>Listing Properties Is Free</h3>
            </div>
            <p>
              Listing a property on YuTara is free. There are no premium
              memberships, subscription plans, or artificial paywalls. The
              platform&apos;s revenue model is based on completed transactions,
              not listing upgrades.
            </p>
            <div className="notice-banner-actions">
              <Link href="/marketplace" className="btn btn-primary">
                Browse Available Land <ArrowRight size={16} />
              </Link>
              <Link href="/register" className="btn btn-outline">
                Register to List Land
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
              Verified Panabo City land marketplace helping buyers and
              landowners connect and transact with confidence.
            </p>
          </div>
          <div>
            <div className="footer-heading">Quick Links</div>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/marketplace">Marketplace</Link></li>
              <li><Link href="/services">Services</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Services</div>
            <ul className="footer-links">
              <li><Link href="/marketplace">Digital Land Marketplace</Link></li>
              <li><Link href="/marketplace">Property Discovery</Link></li>
              <li><Link href="/services">Buyer-Seller Connection</Link></li>
              <li><Link href="/services">Digital Reservation</Link></li>
              <li><Link href="/services">Transaction Tracking</Link></li>
              <li><Link href="/services">Agency-Assisted Transfer</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Panabo Desk</div>
            <ul className="footer-links">
              <li><Link href="/contact">Panabo City, Davao del Norte</Link></li>
              <li><a href="mailto:YutaraPanabo@gmail.com">YutaraPanabo@gmail.com</a></li>
              <li><a href="tel:+639171234567">+63 917 123 4567</a></li>
            </ul>
            <div className="footer-social">
              <Link href="/contact">Facebook</Link>
              <Link href="/contact">X</Link>
              <Link href="/contact">Instagram</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-bottom-text">© 2026 YuTara • Panabo City, Davao del Norte. All rights reserved.</span>
          <span className="footer-bottom-text">Internal verification does not replace legal or government due diligence.</span>
        </div>
      </footer>
    </div>
  );
}
