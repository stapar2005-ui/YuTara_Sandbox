"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardCheck, FileText, History, LogOut, Menu, ShieldAlert, X } from "lucide-react";
import { DemoUser, logoutSession } from "@/lib/demo-auth";
import { isAgencyRole } from "@/lib/agency-service";
import { SITE_IDENTITY } from "@/lib/site-config";
import { setStoredTheme } from "@/lib/theme";

const REVIEWER_SECTIONS = [
  { key: "queue", label: "Review Queue", icon: ClipboardCheck },
  { key: "published", label: "Published Listings", icon: FileText },
  { key: "audit", label: "Audit & Gates", icon: History },
] as const;

export function AgencyLayout({
  session,
  children,
  activeSection,
  setActiveSection,
}: {
  session: DemoUser | null;
  children: React.ReactNode;
  activeSection?: string;
  setActiveSection?: (key: string) => void;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const currentSection = activeSection ?? "queue";
  const isReviewer = Boolean(session && isAgencyRole(session.role));

  if (!isReviewer || !session) return null;

  async function logout() {
    await logoutSession();
    setStoredTheme("light");
    window.location.replace("/");
  }

  return (
    <div className="reviewer-workspace">
      <header className="rw-topbar">
        <div className="rw-topbar-inner">
          <div className="rw-brand-group">
            <Link href="/agency" className="rw-brand-title">
              <strong>Proposed Reviewer Workspace</strong>
              <span>Simulated Demo · Lucky Seven Palette Preview</span>
            </Link>
            <span className="rw-proposed-pill">
              <ShieldAlert size={13} aria-hidden="true" />
              {SITE_IDENTITY.proposedCollaborationLabel}
            </span>
          </div>

          <div className="rw-topbar-actions">
            <Link href="/" className="rw-nav-link">
              Public Site
            </Link>
            <span className="rw-user-meta">
              {session.name} ({session.role.replaceAll("_", " ")})
            </span>
            <button type="button" className="rw-btn-gold" onClick={() => void logout()}>
              <LogOut size={14} /> Log out
            </button>
            <button
              type="button"
              className="rw-mobile-toggle"
              aria-label="Toggle workspace menu"
              onClick={() => setMobileNavOpen((o) => !o)}
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      <div className="rw-shell">
        <aside className={`rw-sidebar ${mobileNavOpen ? "open" : ""}`} aria-label="Reviewer navigation">
          <div className="rw-sidebar-title">Document Review</div>
          <nav className="rw-sidebar-nav">
            {REVIEWER_SECTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={currentSection === item.key ? "active" : ""}
                  onClick={() => {
                    setActiveSection?.(item.key);
                    setMobileNavOpen(false);
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="rw-sidebar-note">
            <strong>Scope Reminder</strong>
            <p>
              Simulated decisions are labeled <em>Demo document review</em>{" "}
              until written agreement, PRC broker credentials, and legal review
              are confirmed.
            </p>
          </div>
        </aside>

        <main className="rw-main">{children}</main>
      </div>
    </div>
  );
}
