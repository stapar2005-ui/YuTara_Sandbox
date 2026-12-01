"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Compass, FileText } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { Reveal } from "@/components/Reveal";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

export default function AboutPage() {
  const [session, setSession] = useState<DemoUser | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSession(getStoredSession()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">About YuTara</div>
              <h2>Our Story</h2>
              <p>
                A simpler way to buy and sell land in Panabo City.
              </p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} /> Panabo City · Davao del Norte
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <Reveal className="carto-kpi-strip">
            <div className="carto-kpi-card">
              <strong>Panabo City</strong>
              <span>Local land marketplace</span>
            </div>
            <div className="carto-kpi-card">
              <strong>₱0 Fee</strong>
              <span>Free to list any lot</span>
            </div>
            <div className="carto-kpi-card">
              <strong>Guided Transfer</strong>
              <span>Escrow, signing, and title help</span>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="carto-editorial-banner">
              <div
                className="carto-editorial-banner-bg"
                style={{
                  backgroundImage: `url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=85")`,
                }}
              />
              <div className="carto-editorial-caption">
                <div className="hero-eyebrow" style={{ marginBottom: "0.35rem" }}>
                  Local First · Davao del Norte
                </div>
                <h3>Real land. Clear process.</h3>
                <p>
                  Direct owner chat and guided paperwork in one place.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={110} className="about-content-grid">
            <div>
              <h3>Our Mission</h3>
              <p>
                Connect land buyers and owners directly with clear info and safe transfers.
              </p>
              <h3 style={{ marginTop: "1.5rem" }}>Our Vision</h3>
              <p>
                Make buying land in the Philippines simple and trustworthy.
              </p>
            </div>
            <div>
              <h3>Our Values</h3>
              <ul className="carto-values-list">
                <li className="carto-value-item">
                  <Check size={16} style={{ color: "var(--action-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Trust</strong> — Clear prices and real updates
                  </span>
                </li>
                <li className="carto-value-item">
                  <Check size={16} style={{ color: "var(--action-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Simple</strong> — Easy for first-time buyers
                  </span>
                </li>
                <li className="carto-value-item">
                  <Check size={16} style={{ color: "var(--action-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Safe</strong> — Partner agency handles paperwork
                  </span>
                </li>
                <li className="carto-value-item">
                  <Check size={16} style={{ color: "var(--action-green)", marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <strong>Fast</strong> — Browse, visit, and track online
                  </span>
                </li>
              </ul>
            </div>
          </Reveal>

          <Reveal delay={140}>
            <div className="carto-notice-paper">
              <div className="doc-sheet-eyebrow">
                <FileText size={13} /> Good to Know
              </div>
              <h3>Before You Buy</h3>
              <p>
                YuTara does not replace official government title checks. Always
                verify ownership before closing a purchase.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="public-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand-text">YuTara</div>
            <div className="footer-slogan">Yuta ba? YuTara!</div>
            <p className="footer-description">
              Buy and sell land in Panabo City with clear listings and guided title transfer.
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
              <li><Link href="/">Digital Land Marketplace</Link></li>
              <li><Link href="/">Property Discovery</Link></li>
              <li><Link href="/">Buyer-Seller Connection</Link></li>
              <li><Link href="/">Digital Reservation</Link></li>
              <li><Link href="/">Transaction Tracking</Link></li>
              <li><Link href="/">Agency-Assisted Transfer</Link></li>
            </ul>
          </div>
          <div>
            <div className="footer-heading">Contact</div>
            <ul className="footer-links">
              <li><Link href="/">Panabo City, Davao del Norte</Link></li>
              <li><Link href="/">support@yutara.com</Link></li>
              <li><Link href="/">+63 917 123 4567</Link></li>
            </ul>
            <div className="footer-social">
              <Link href="/">facebook</Link>
              <Link href="/">twitter</Link>
              <Link href="/">instagram</Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-bottom-text">© 2024 YuTara Marketplace. All rights reserved.</span>
          <span className="footer-bottom-text">Internal verification does not replace legal or government due diligence.</span>
        </div>
      </footer>
    </div>
  );
}
