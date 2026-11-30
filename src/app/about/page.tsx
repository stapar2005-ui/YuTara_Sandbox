"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Globe,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Trust",
    text: "Transparent listing standards, upfront pricing, and clear property documentation.",
  },
  {
    icon: Globe,
    title: "Accessibility",
    text: "Land discovery and reservation made straightforward for local Panabo and remote OFW buyers.",
  },
  {
    icon: Award,
    title: "Professionalism",
    text: "Agency-assisted, step-by-step documentation and organized transfer workflows.",
  },
  {
    icon: Sparkles,
    title: "Convenience",
    text: "Search parcels, schedule site visits, and track milestones from one unified platform.",
  },
];

const TEAM = [
  {
    name: "Sam Tapar",
    role: "Programmer",
    earth: false,
    photo: "/images/team/team-sam-tapar.png",
    bio: "Develops core YuTara marketplace features, interactive buyer-seller messaging, and land listing workflows.",
  },
  {
    name: "John Aj Castro",
    role: "Project Manager, Agentic AI Engineer",
    earth: true,
    photo: "/images/team/team-john-aj-castro.png",
    bio: "Leads project planning, milestone execution, and agentic AI engineering across YuTara's platform development.",
  },
  {
    name: "Jian T. Castillon",
    role: "System Analyst",
    earth: false,
    photo: "/images/team/team-jian-castillon.png",
    bio: "Designs system requirements, Panabo City land data models, and end-to-end reservation workflow architecture.",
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
            <div className="eyebrow">Our Startup Story</div>
            <h1 className="page-hero-title">About YuTara</h1>
            <p className="page-hero-lead">
              Modernizing land discovery and document verification across Panabo
              City, Davao del Norte — connecting buyers directly with landowners
              through a transparent digital marketplace.
            </p>
            <div className="about-pillar-row">
              <span className="about-pillar-chip">
                <MapPin size={15} /> Panabo City Focus
              </span>
              <span className="about-pillar-chip">
                <ShieldCheck size={15} /> Direct Buyer-Seller Chat
              </span>
              <span className="about-pillar-chip">
                <Users size={15} /> Built by Team Cri-Ters
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="about-story-grid">
            <div className="about-story-card problem">
              <div className="about-story-tag">
                <span className="about-story-icon" aria-hidden="true">
                  <AlertCircle size={18} />
                </span>
                The Local Problem
              </div>
              <h3>Fragmented &amp; Unverified Listings</h3>
              <p>
                Local buyers and OFW investors often rely on scattered social
                media posts without standardized parcel records or clear
                transaction visibility.
              </p>
              <ul className="about-story-bullets">
                <li>Unclear land title disclosures and lot measurements</li>
                <li>Unverified sellers and inconsistent pricing details</li>
                <li>Manual, disorganized agency coordination</li>
              </ul>
            </div>

            <div className="about-story-card solution">
              <div className="about-story-tag">
                <span className="about-story-icon" aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                The YuTara Solution
              </div>
              <h3>Structured Digital Marketplace</h3>
              <p>
                YuTara unifies Panabo City land discovery with structured
                property records, upfront pricing, and agency-assisted transfer
                workflows.
              </p>
              <ul className="about-story-bullets">
                <li>Pre-screened title references, tax details, and owner IDs</li>
                <li>Upfront pricing, lot area metrics, and GPS coordinates</li>
                <li>Tracked digital reservation and agency transfer workflow</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="team-section fade-up">
        <div className="container">
          <div className="section-heading section-heading-centered">
            <div className="eyebrow">Project Founders</div>
            <h2>Meet Team Cri-Ters</h2>
            <p>The student founders behind the YuTara Land Marketplace System.</p>
          </div>
          <div className="team-grid">
            {TEAM.map((member) => (
              <article key={member.name} className="team-card">
                <div className={`team-card-banner ${member.earth ? "earth" : ""}`} />
                <div className="team-avatar-wrap">
                  <Image
                    src={member.photo}
                    alt={member.name}
                    width={92}
                    height={92}
                    unoptimized
                  />
                </div>
                <div className="team-card-body">
                  <h3>{member.name}</h3>
                  <span className={`team-role-pill ${member.earth ? "earth" : ""}`}>
                    {member.role}
                  </span>
                  <p>{member.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section fade-up">
        <div className="container">
          <div className="section-heading section-heading-centered">
            <div className="eyebrow">Principles</div>
            <h2>Our Core Values</h2>
            <p>
              Every interaction on YuTara is built to make land ownership clear,
              accessible, and well-documented.
            </p>
          </div>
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
              <Link href="/contact" className="btn btn-outline">
                Contact Our Team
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
