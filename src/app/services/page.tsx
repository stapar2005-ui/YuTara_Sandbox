"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ClipboardCheck,
  Compass,
  Handshake,
  Landmark,
  Map,
  SlidersHorizontal,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { Reveal } from "@/components/Reveal";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

export default function ServicesPage() {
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
              <div className="eyebrow">Services Offered</div>
              <h2>How We Help</h2>
              <p>
                Simple tools to browse, book, and transfer land.
              </p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} /> 6 Simple Services
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <div className="services-grid">
            <Reveal delay={40}>
              <div className="card">
                <div className="card-body">
                  <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                    <Map size={20} />
                  </div>
                  <h3>Land Listings</h3>
                  <p>Real photos, lot sizes, and clear prices in Panabo.</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={90}>
              <div className="card">
                <div className="card-body">
                  <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                    <SlidersHorizontal size={20} />
                  </div>
                  <h3>Quick Search</h3>
                  <p>Filter fast by area, lot type, budget, or map.</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={140}>
              <div className="card">
                <div className="card-body">
                  <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                    <Handshake size={20} />
                  </div>
                  <h3>Direct Chat</h3>
                  <p>Message owners and book site visits online.</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={190}>
              <div className="card">
                <div className="card-body">
                  <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                    <ClipboardCheck size={20} />
                  </div>
                  <h3>Online Booking</h3>
                  <p>Reserve your chosen lot and check status anytime.</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="card">
                <div className="card-body">
                  <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                    <Activity size={20} />
                  </div>
                  <h3>Live Tracking</h3>
                  <p>Follow every step from payment to title release.</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={290}>
              <div className="card">
                <div className="card-body">
                  <div className="feature-icon" style={{ marginBottom: "1rem" }}>
                    <Landmark size={20} />
                  </div>
                  <h3>Title Transfer</h3>
                  <p>Our partner agency guides signing and documents.</p>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal delay={100}>
            <div className="carto-notice-grass">
              <div className="eyebrow" style={{ marginBottom: "0.45rem" }}>
                Free for Sellers
              </div>
              <h3>List your land for ₱0.</h3>
              <p>
                No listing fees or subscriptions — you only pay when your lot sells.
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
