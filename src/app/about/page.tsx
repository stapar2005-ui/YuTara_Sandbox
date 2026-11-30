"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Compass,
  Info,
  MapPin,
  Target,
  Users,
} from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { DemoUser, getStoredSession } from "@/lib/demo-auth";

const TEAM = [
  {
    name: "Sam Tapar",
    role: "Programmer",
    earth: false,
    photo: "/images/team/team-sam-tapar.png",
    bio: "Develops core YuTara marketplace interfaces, listing workflows, and interactive buyer-seller features.",
  },
  {
    name: "John Aj Castro",
    role: "Project Manager, Agentic AI Engineer",
    earth: true,
    photo: "/images/team/team-john-aj-castro.png",
    bio: "Leads project planning, product direction, and agentic AI engineering across the YuTara prototype.",
  },
  {
    name: "Jian T. Castillon",
    role: "System Analyst",
    earth: false,
    photo: "/images/team/team-jian-castillon.png",
    bio: "Designs system requirements, Panabo City parcel data structures, and end-to-end user workflow architecture.",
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
        <div className="topo-pattern" aria-hidden="true" />
        <div className="container">
          <div className="page-hero-inner">
            <div className="eyebrow">About YuTara</div>
            <h1 className="page-hero-title">Making Land Discovery Clearer.</h1>
            <p className="page-hero-lead">
              YuTara is a student-developed PropTech startup from Davao del
              Norte State College working to make discovering and comparing land
              properties in Panabo City more organized, approachable, and
              transparent.
            </p>
            <div className="about-pillar-row">
              <span className="about-pillar-chip">
                <Building2 size={15} /> Davao del Norte State College
              </span>
              <span className="about-pillar-chip">
                <MapPin size={15} /> Initial Focus: Panabo City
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
                  <AlertCircle size={17} />
                </span>
                Why YuTara Was Developed
              </div>
              <h3>The Problem We Address</h3>
              <p>
                Searching for land in Panabo City often means scrolling through
                scattered social posts with missing prices, unclear lot
                measurements, and disorganized contact details.
              </p>
              <ul className="about-story-bullets">
                <li>
                  Fragmented listings make side-by-side comparison difficult
                </li>
                <li>
                  First-time land buyers often lack a clear overview of needed
                  documents
                </li>
                <li>
                  Sellers have no dedicated local directory built specifically
                  for land parcels
                </li>
              </ul>
            </div>

            <div className="about-story-card">
              <div className="about-story-tag">
                <span className="about-story-icon" aria-hidden="true">
                  <Target size={17} />
                </span>
                Our Mission
              </div>
              <h3>Accessible &amp; Organized Discovery</h3>
              <p>
                Our mission is to give everyday property seekers and landowners
                a clean, centralized platform where important land information
                is easy to find and understand.
              </p>
              <ul className="about-story-bullets">
                <li>
                  Present asking price, lot area, barangay, and road access
                  consistently
                </li>
                <li>
                  Keep the interface friendly for non-technical and first-time
                  users
                </li>
                <li>
                  Encourage informed review before any real-world commitment
                </li>
              </ul>
            </div>

            <div className="about-story-card olive">
              <div className="about-story-tag">
                <span className="about-story-icon" aria-hidden="true">
                  <Compass size={17} />
                </span>
                Our Vision &amp; Local Focus
              </div>
              <h3>Starting in Panabo City</h3>
              <p>
                We envision a trusted regional digital land ecosystem rooted in
                local geography — beginning with Panabo City&apos;s residential,
                agricultural, and commercial corridors.
              </p>
              <ul className="about-story-bullets">
                <li>
                  Initial coverage focused across Panabo City, Davao del Norte
                </li>
                <li>
                  Rooted in student innovation at Davao del Norte State College
                </li>
                <li>
                  Guided by our local brand spirit: <em>Yuta ba? YuTara!</em>
                </li>
              </ul>
            </div>

            <div className="about-story-card">
              <div className="about-story-tag">
                <span className="about-story-icon" aria-hidden="true">
                  <Users size={17} />
                </span>
                Industry Collaboration
              </div>
              <h3>Working with Real Estate Professionals</h3>
              <p>
                Digital discovery works best alongside qualified experts. YuTara
                is designed to collaborate with real estate professionals rather
                than replace them.
              </p>
              <ul className="about-story-bullets">
                <li>
                  Supports structured referrals to licensed brokers and local
                  partner agencies
                </li>
                <li>
                  Highlights documents that need legal and government registry
                  checks
                </li>
                <li>
                  Clearly separates prototype tools from official verification
                  authorities
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="team-section fade-up">
        <div className="container">
          <div className="section-heading section-heading-centered">
            <div className="eyebrow">Student Startup Founders</div>
            <h2>Meet Team Cri-Ters</h2>
            <p>
              The student developers from Davao del Norte State College building
              the YuTara Digital Land Marketplace prototype.
            </p>
          </div>
          <div className="team-grid">
            {TEAM.map((member) => (
              <article key={member.name} className="team-card">
                <div
                  className={`team-card-banner ${member.earth ? "earth" : ""}`}
                />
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
                  <span
                    className={`team-role-pill ${member.earth ? "earth" : ""}`}
                  >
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
          <div className="notice-banner notice-banner-cream" style={{ marginTop: 0 }}>
            <div className="notice-banner-head">
              <Info size={20} />
              <h3>MVP Prototype Transparency Notice</h3>
            </div>
            <p>
              YuTara is currently an academic and startup prototype developed at
              Davao del Norte State College. It does not independently certify
              land titles, access government registries, or process real
              financial transactions. Prospective buyers and sellers should
              always conduct independent legal and government due diligence with
              licensed professionals.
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
