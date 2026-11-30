"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Info, Mail, MapPin, Phone, Send } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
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

      <section className="page-hero fade-up">
        <div className="container">
          <div className="page-hero-inner">
            <div className="eyebrow">Get In Touch</div>
            <h1 className="page-hero-title">Contact the YuTara Panabo Team</h1>
            <p className="page-hero-lead">
              Reach out for Panabo City property inquiries, landowner listing
              assistance, or local site visit coordination.
            </p>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-card-panel">
              <span className="badge badge-green">Panabo City Operations</span>
              <h2>Official Contact Channels</h2>
              <p className="contact-info-lead">
                Our student startup team (Team Cri-Ters) and affiliated Panabo
                City property coordinators assist buyers and landowners across
                Panabo City.
              </p>

              <div className="contact-detail-list">
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Mail size={20} />
                  </span>
                  <div>
                    <strong>Official Email</strong>
                    <p>
                      <a href="mailto:YutaraPanabo@gmail.com">
                        YutaraPanabo@gmail.com
                      </a>
                    </p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Phone size={20} />
                  </span>
                  <div>
                    <strong>Panabo Coordination Desk</strong>
                    <p>
                      <a href="tel:+639171234567">+63 917 123 4567</a>
                    </p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <MapPin size={20} />
                  </span>
                  <div>
                    <strong>Primary Focus Area</strong>
                    <p>
                      Panabo City, Davao del Norte — focused on verified land
                      listings across Panabo City barangays.
                    </p>
                  </div>
                </div>
              </div>

              <div className="contact-social-row">
                <span className="contact-social-label">Follow YuTara</span>
                <div className="contact-social-pills">
                  <Link href="/contact" className="contact-social-pill">Facebook</Link>
                  <Link href="/contact" className="contact-social-pill">X</Link>
                  <Link href="/contact" className="contact-social-pill">Instagram</Link>
                </div>
              </div>
            </div>

            <div className="contact-card-panel">
              <span className="badge badge-brown-soft">Direct Message</span>
              <h2>Send an Inquiry</h2>
              <p className="contact-form-lead">
                Submit your question below and our Panabo City team will review
                and respond right away.
              </p>
              <form onSubmit={handleContactSubmit}>
                {contactSubmitted ? (
                  <div className="contact-success-box" role="status">
                    <CheckCircle2 size={22} />
                    <div>
                      <strong>Message sent.</strong>
                      <p>
                        Thank you for contacting YuTara. Our Panabo City desk
                        will get back to you as soon as possible.
                      </p>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setContactSubmitted(false)}
                      >
                        Send another message
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="form-field">
                      <label className="label" htmlFor="contact-name">
                        Your Full Name
                      </label>
                      <input
                        id="contact-name"
                        className="input"
                        type="text"
                        placeholder="e.g., Maria Clara"
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label className="label" htmlFor="contact-email">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        className="input"
                        type="email"
                        placeholder="you@example.com"
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label className="label" htmlFor="contact-subject">
                        Inquiry Topic
                      </label>
                      <select id="contact-subject" className="input" defaultValue="Buyer Property Inquiry (Panabo City)">
                        <option value="Buyer Property Inquiry (Panabo City)">
                          Buyer Property Inquiry (Panabo City)
                        </option>
                        <option value="Landowner Listing Assistance">
                          Landowner Listing Assistance
                        </option>
                        <option value="Site Visit Coordination">
                          Site Visit Coordination
                        </option>
                        <option value="Agency Transfer Question">
                          Agency Transfer Question
                        </option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="label" htmlFor="contact-message">
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        className="input textarea"
                        placeholder="Tell us which Panabo City property or barangay you are interested in..."
                        required
                      />
                    </div>
                    <button
                      className="button button-primary"
                      type="submit"
                      style={{ width: "100%" }}
                    >
                      <Send size={15} /> Send Inquiry
                    </button>
                  </>
                )}
              </form>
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
              and government due diligence before completing a purchase.
            </p>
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
