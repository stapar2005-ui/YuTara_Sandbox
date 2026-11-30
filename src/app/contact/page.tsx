"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Info, Mail, MapPin, Phone, Send } from "lucide-react";
import { AppNav } from "@/components/AppNav";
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
            <div className="eyebrow">Contact Us</div>
            <h1 className="page-hero-title">Get in Touch</h1>
            <p className="page-hero-lead">
              Have questions about YuTara or need assistance with a property
              listing? Our Panabo City desk is ready to help.
            </p>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-info-panel">
              <h3>Contact Information</h3>
              <p className="contact-info-lead">
                Reach out to our team directly through any of the channels
                below.
              </p>

              <div className="contact-detail-list">
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <MapPin size={20} />
                  </span>
                  <div>
                    <strong>Office Address</strong>
                    <p>Panabo City, Davao del Norte, Philippines</p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Mail size={20} />
                  </span>
                  <div>
                    <strong>Email</strong>
                    <p>
                      <a href="mailto:support@yutara.com">support@yutara.com</a>
                    </p>
                  </div>
                </div>
                <div className="contact-detail-item">
                  <span className="feature-icon" aria-hidden="true">
                    <Phone size={20} />
                  </span>
                  <div>
                    <strong>Mobile</strong>
                    <p>
                      <a href="tel:+639171234567">+63 917 123 4567 (Panabo Desk)</a>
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

            <div className="card contact-form-card">
              <div className="card-body">
                <h3>Send us a message</h3>
                <p className="contact-form-lead">
                  Fill out the form below and we will get back to you as soon
                  as possible.
                </p>
                <form onSubmit={handleContactSubmit}>
                  {contactSubmitted ? (
                    <div className="contact-success-box" role="status">
                      <CheckCircle2 size={22} />
                      <div>
                        <strong>Message sent.</strong>
                        <p>
                          Thank you for contacting YuTara. We will get back to
                          you as soon as possible.
                        </p>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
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
                          Full name
                        </label>
                        <input
                          id="contact-name"
                          className="input"
                          type="text"
                          placeholder="Your full name"
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label className="label" htmlFor="contact-email">
                          Email address
                        </label>
                        <input
                          id="contact-email"
                          className="input"
                          type="email"
                          placeholder="Enter your email"
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label className="label" htmlFor="contact-subject">
                          Subject
                        </label>
                        <input
                          id="contact-subject"
                          className="input"
                          type="text"
                          placeholder="What is this about?"
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label className="label" htmlFor="contact-message">
                          Message
                        </label>
                        <textarea
                          id="contact-message"
                          className="input textarea"
                          placeholder="How can we help you?"
                          required
                        />
                      </div>
                      <button className="button button-primary" type="submit">
                        <Send size={15} /> Send Message
                      </button>
                    </>
                  )}
                </form>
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
              and government due diligence before completing a purchase.
            </p>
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
