"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  Landmark,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

const SERVICES = [
  {
    icon: Search,
    title: "Digital Land Marketplace",
    description:
      "Browse available land listings across Panabo City with detailed property information, parcel coordinates, and transparent pricing.",
  },
  {
    icon: SlidersHorizontal,
    title: "Property Discovery",
    description:
      "Search and filter properties by barangay, property type, budget range, and land area to pinpoint the right opportunity.",
  },
  {
    icon: Users,
    title: "Buyer-Seller Connection",
    description:
      "Connect directly with property owners through structured inquiries, site-visit bookings, and clear status updates.",
  },
  {
    icon: CalendarCheck,
    title: "Digital Reservation",
    description:
      "Request property bookings online and track every reservation milestone through an organized digital workflow.",
  },
  {
    icon: Activity,
    title: "Transaction Tracking",
    description:
      "Monitor transaction progress from initial agreement and escrow to document signing and transfer completion.",
  },
  {
    icon: Landmark,
    title: "Agency-Assisted Transfer",
    description:
      "The affiliated agency coordinates document collection, verification checks, and land transfer processing for a smooth closing.",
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
        <div className="container">
          <div className="page-hero-inner">
            <div className="eyebrow">Services Offered</div>
            <h1 className="page-hero-title">How We Help You</h1>
            <p className="page-hero-lead">
              A complete suite of property technology services designed to make
              land discovery, reservation, and transfer simple and secure.
            </p>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="services-grid">
            {SERVICES.map((service) => (
              <div key={service.title} className="card service-card fade-up">
                <div className="card-body">
                  <div className="feature-icon">
                    <service.icon size={22} />
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </div>
              </div>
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
              <Link href="/register" className="btn btn-ghost">
                Register to List Land
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="public-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand-text">YuTara</div>
            <div className="footer-slogan">Yuta ba? YuTara!</div>
            <p className="footer-description">
              A trusted Philippine land marketplace helping people discover
              land, connect with sellers, and transact with confidence.
            </p>
          </div>
          <div>
            <div className="footer-heading">Quick Links</div>
            <ul className="footer-links">
              <li><Link href="/">Home</Link></li>
              <li><Link href="/marketplace">Marketplace</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/services">Services Offered</Link></li>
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
            <div className="footer-heading">Contact</div>
            <ul className="footer-links">
              <li><Link href="/contact">Panabo City, Davao del Norte</Link></li>
              <li><a href="mailto:support@yutara.com">support@yutara.com</a></li>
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
          <span className="footer-bottom-text">© 2026 YuTara Marketplace. All rights reserved.</span>
          <span className="footer-bottom-text">Internal verification does not replace legal or government due diligence.</span>
        </div>
      </footer>
    </div>
  );
}
