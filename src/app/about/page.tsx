"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Compass,
  Globe,
  Info,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Trust",
    text: "Transparent listing standards, clear pricing, and direct communication.",
  },
  {
    icon: Globe,
    title: "Accessibility",
    text: "Land discovery and reservation made straightforward for local and remote buyers.",
  },
  {
    icon: Award,
    title: "Professionalism",
    text: "Agency-assisted, step-by-step documentation and organized transfer workflows.",
  },
  {
    icon: Sparkles,
    title: "Convenience",
    text: "Search parcels, schedule site visits, and track milestones from anywhere.",
  },
];

export default function AboutPage() {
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
            <div className="eyebrow">About YuTara</div>
            <h1 className="page-hero-title">Our Story</h1>
            <p className="page-hero-lead">
              YuTara is a property technology platform built to make land
              discovery and transactions simple, transparent, and accessible.
              Starting in Panabo City, Davao del Norte, we connect buyers
              directly with property owners through a modern digital
              marketplace.
            </p>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="about-content-grid">
            <div className="info-stack">
              <div className="card info-card">
                <div className="card-body">
                  <div className="feature-icon">
                    <Target size={20} />
                  </div>
                  <h3>Our Mission</h3>
                  <p>
                    To create a trusted digital land marketplace where property
                    buyers and sellers can connect with confidence, supported by
                    professional agency-assisted transfer processing.
                  </p>
                </div>
              </div>
              <div className="card info-card">
                <div className="card-body">
                  <div className="feature-icon">
                    <Compass size={20} />
                  </div>
                  <h3>Our Vision</h3>
                  <p>
                    To become the leading property technology platform in the
                    Philippines, making land transactions accessible to
                    everyone.
                  </p>
                </div>
              </div>
            </div>

            <div className="card info-card">
              <div className="card-body">
                <div className="eyebrow" style={{ marginBottom: "0.5rem" }}>
                  Principles
                </div>
                <h3>Our Values</h3>
                <ul className="values-list">
                  {VALUES.map((item) => (
                    <li key={item.title} className="value-item">
                      <span className="value-icon" aria-hidden="true">
                        <item.icon size={18} />
                      </span>
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="notice-banner">
            <div className="notice-banner-head">
              <Info size={20} />
              <h3>Important Notice</h3>
            </div>
            <p>
              YuTara does not guarantee legal ownership or perform official
              government verification. Buyers should conduct appropriate legal
              and government due diligence before completing a purchase. The
              affiliated agency coordinates the land-transfer process, but does
              not replace independent legal advice.
            </p>
            <div className="notice-banner-actions">
              <Link href="/marketplace" className="btn btn-primary">
                Explore Marketplace <ArrowRight size={16} />
              </Link>
              <Link href="/contact" className="btn btn-ghost">
                Contact Our Team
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
