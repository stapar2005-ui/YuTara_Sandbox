"use client";

import Link from "next/link";
import { CORE_SERVICES, SITE_CONTACT, SITE_IDENTITY } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="public-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <div className="footer-brand-text">{SITE_IDENTITY.brandName}</div>
          <div className="footer-slogan">{SITE_IDENTITY.tagline}</div>
          <p className="footer-description">{SITE_IDENTITY.serviceDescription}</p>
        </div>

        <div>
          <div className="footer-heading">Quick Links</div>
          <ul className="footer-links">
            <li><Link href="/">Home</Link></li>
            <li><Link href="/marketplace">Marketplace</Link></li>
            <li><Link href="/marketplace/map">Map View</Link></li>
            <li><Link href="/about">About Us</Link></li>
            <li><Link href="/services">Services &amp; Pricing</Link></li>
            <li><Link href="/contact">Contact Us</Link></li>
            <li><Link href="/privacy">Privacy Notice</Link></li>
            <li><Link href="/terms">Terms of Use</Link></li>
          </ul>
        </div>

        <div>
          <div className="footer-heading">Services</div>
          <ul className="footer-links">
            {CORE_SERVICES.map((service) => (
              <li key={service.id}>
                <Link href={service.href}>{service.title}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="footer-heading">Contact</div>
          <ul className="footer-links">
            <li>{SITE_CONTACT.serviceArea}</li>
            {SITE_CONTACT.address && <li>{SITE_CONTACT.address}</li>}
            {SITE_CONTACT.email && (
              <li>
                <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>
              </li>
            )}
            {SITE_CONTACT.phone && <li>{SITE_CONTACT.phone}</li>}
            {!SITE_CONTACT.email && !SITE_CONTACT.phone && (
              <li>
                <Link href="/contact">Contact form (official desk details pending)</Link>
              </li>
            )}
          </ul>
          <div className="footer-social">
            <Link href="/privacy">Privacy Notice</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span className="footer-bottom-text">
          © {new Date().getFullYear()} YuTara Sandbox · Panabo City Proof-of-Concept
        </span>
        <span className="footer-bottom-text">
          {SITE_IDENTITY.documentReviewDisclaimer}
        </span>
      </div>
    </footer>
  );
}
