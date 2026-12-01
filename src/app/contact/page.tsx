"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Compass, FileText, Mail, MapPin, Phone } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { Reveal } from "@/components/Reveal";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

export default function ContactPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSession(getStoredSession()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function handleContactSubmit(event: React.FormEvent) {
    event.preventDefault();
    setContactSubmitted(true);
  }
  return (
    <div className="app-shell">
      <AppNav session={session} />

      <div className="carto-header-band fade-up">
        <div className="container">
          <div className="section-heading" style={{ marginBottom: 0 }}>
            <div>
              <div className="eyebrow">Contact Us</div>
              <h2>Get in Touch</h2>
              <p>
                Need help with a lot or transfer? Message our Panabo team.
              </p>
            </div>
            <span className="carto-coord-tag">
              <Compass size={14} /> Panabo Desk · Davao del Norte
            </span>
          </div>
        </div>
      </div>

      <section className="section fade-up">
        <div className="container">
          <Reveal className="contact-grid">
            <div>
              <h3>Panabo Desk</h3>
              <p style={{ margin: "0.5rem 0 1.25rem" }}>
                Support for buyers, sellers, and transfers.
              </p>

              <div className="carto-office-blueprint">
                <div className="eyebrow" style={{ marginBottom: "0.65rem" }}>
                  Local Operations Desk
                </div>
                <div className="carto-contact-row" style={{ marginBottom: "0.75rem" }}>
                  <span className="carto-contact-icon">
                    <MapPin size={17} />
                  </span>
                  <div>
                    <strong>Office Address</strong>
                    <p style={{ margin: "0.2rem 0 0", color: "var(--muted-color)" }}>
                      Panabo City, Davao del Norte, Philippines
                    </p>
                  </div>
                </div>
                <span className="map-coord-tag">7.3080° N · 125.6840° E</span>
              </div>

              <div className="carto-contact-row">
                <span className="carto-contact-icon">
                  <Mail size={17} />
                </span>
                <div>
                  <strong>Email</strong>
                  <p style={{ margin: "0.25rem 0 0", color: "var(--muted-color)" }}>
                    support@yutara.com
                  </p>
                </div>
              </div>
              <div className="carto-contact-row">
                <span className="carto-contact-icon">
                  <Phone size={17} />
                </span>
                <div>
                  <strong>Mobile</strong>
                  <p style={{ margin: "0.25rem 0 0", color: "var(--muted-color)" }}>
                    +63 917 123 4567 (Panabo Desk)
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", gap: "1rem", marginTop: "1.25rem" }}>
                <Link href="/" style={{ color: "var(--action-green)", textDecoration: "none", fontWeight: 600 }}>facebook</Link>
                <Link href="/" style={{ color: "var(--action-green)", textDecoration: "none", fontWeight: 600 }}>twitter</Link>
                <Link href="/" style={{ color: "var(--action-green)", textDecoration: "none", fontWeight: 600 }}>instagram</Link>
              </div>
            </div>

            <div className="card">
              <div className="card-body">
                <h3>Send a message</h3>
                <p style={{ color: "var(--muted-color)", marginBottom: "1.5rem" }}>
                  Drop a quick note and we&apos;ll reply soon.
                </p>
                <form onSubmit={handleContactSubmit}>
                  {contactSubmitted && (
                    <div style={{ padding: "1.5rem", background: "var(--background-green)", border: "1px solid var(--green-border)", borderRadius: "var(--radius)", color: "var(--deep-green)" }}>
                      <strong>Message sent.</strong>
                      <p style={{ margin: "0.5rem 0 0" }}>Thank you for contacting YuTara. We will get back to you as soon as possible.</p>
                    </div>
                  )}
                  {!contactSubmitted && (
                    <>
                    <div className="form-field">
                    <label>Full name</label>
                    <input className="input" type="text" placeholder="Your full name" required />
                  </div>
                  <div className="form-field">
                    <label>Email address</label>
                    <input className="input" type="email" placeholder="Enter your email" required />
                  </div>
                  <div className="form-field">
                    <label>Subject</label>
                    <input className="input" type="text" placeholder="What is this about?" required />
                  </div>
                  <div className="form-field" style={{ gridColumn: "1 / -1" }}>
                    <label>Message</label>
                    <textarea className="input textarea" placeholder="How can we help you?" required />
                  </div>
                  <button className="button button-primary" type="submit">
                    Send Message
                  </button>
                    </>
                  )}
                </form>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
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
