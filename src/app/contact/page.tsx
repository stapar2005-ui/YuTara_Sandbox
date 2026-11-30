"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Globe,
  Info,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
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
        <div className="topo-pattern" aria-hidden="true" />
        <div className="container">
          <div className="page-hero-inner">
            <div className="eyebrow">Contact Us</div>
            <h1 className="page-hero-title">Reach the YuTara Team</h1>
            <p className="page-hero-lead">
              Have questions about Panabo City sample listings, our student
              PropTech prototype, or real estate partner collaboration? Connect
              with us using the official project channels below.
            </p>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-card-panel">
              <span className="badge badge-green">Official Project Details</span>
              <h2>Contact Information</h2>
              <p className="contact-info-lead">
                YuTara is developed by student founders at Davao del Norte State
                College in Panabo City. Reach us directly via email or mobile.
              </p>

              <div className="contact-detail-list">
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Mail size={18} />
                  </span>
                  <div>
                    <strong>Email</strong>
                    <p>
                      <a href="mailto:YutaraPanabo@gmail.com">
                        YutaraPanabo@gmail.com
                      </a>
                    </p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Phone size={18} />
                  </span>
                  <div>
                    <strong>Contact Number</strong>
                    <p>
                      <a href="tel:+639510891896">0951 089 1896</a>
                    </p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <MapPin size={18} />
                  </span>
                  <div>
                    <strong>School-Based Address</strong>
                    <p>
                      Davao del Norte State College, Panabo City, Davao del
                      Norte, Philippines
                    </p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Globe size={18} />
                  </span>
                  <div>
                    <strong>Website</strong>
                    <p>
                      <a
                        href="https://yutarasandbox.vercel.app/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        https://yutarasandbox.vercel.app/
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="contact-card-panel">
              <span className="badge badge-brown-soft">Inquiry Form</span>
              <h2>Send a Message</h2>
              <p className="contact-form-lead">
                Use this prototype inquiry form to compose a question, or email
                us directly at{" "}
                <a
                  href="mailto:YutaraPanabo@gmail.com"
                  style={{ color: "var(--action-green)", fontWeight: 600 }}
                >
                  YutaraPanabo@gmail.com
                </a>
                .
              </p>
              <form onSubmit={handleContactSubmit}>
                {contactSubmitted ? (
                  <div className="contact-success-box" role="status">
                    <CheckCircle2 size={22} />
                    <div>
                      <strong>Inquiry recorded in prototype mode.</strong>
                      <p>
                        Thank you for reaching out to YuTara. Because this
                        website is a student prototype without a live mail
                        relay, please also email{" "}
                        <strong>YutaraPanabo@gmail.com</strong> or contact{" "}
                        <strong>0951 089 1896</strong> for immediate replies.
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
                      <select
                        id="contact-subject"
                        className="input"
                        defaultValue="Property Listing Inquiry"
                      >
                        <option value="Property Listing Inquiry">
                          Property Listing Inquiry
                        </option>
                        <option value="Landowner Listing Question">
                          Landowner Listing Question
                        </option>
                        <option value="Site Visit Coordination">
                          Site Visit Coordination
                        </option>
                        <option value="Real Estate Partner Collaboration">
                          Real Estate Partner Collaboration
                        </option>
                        <option value="General Prototype Feedback">
                          General Prototype Feedback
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
                        placeholder="Tell us about the Panabo City property, barangay, or question you have in mind..."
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

          <div className="notice-banner notice-banner-cream">
            <div className="notice-banner-head">
              <Info size={20} />
              <h3>Prototype Notice</h3>
            </div>
            <p>
              YuTara is a student-developed prototype from Davao del Norte State
              College. It does not perform official government land verification
              or provide legal counsel. Always consult licensed real estate and
              legal professionals for actual land transactions.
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
