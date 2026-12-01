"use client";

import Link from "next/link";
import { useState } from "react";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { clearStoredSession, DemoUser } from "@/lib/demo-auth";
import { isAgencyRole } from "@/lib/agency-service";
import { setStoredTheme } from "@/lib/theme";
import { useAutoHideHeader } from "@/lib/use-auto-hide-header";

const AGENCY_SECTIONS = [
  { key: "overview", label: "Overview", icon: "layout" },
  { key: "transactions", label: "All Transactions", icon: "list" },
  { key: "intake", label: "New Transaction Intake", icon: "plus-circle" },
  { key: "documents", label: "Document Management", icon: "file-text" },
  { key: "review", label: "Document Review", icon: "check-circle" },
  { key: "queue", label: "Processing Queue", icon: "clock" },
  { key: "clients", label: "Client Management", icon: "users" },
  { key: "completed", label: "Completed Transfers", icon: "award" },
  { key: "reports", label: "Reports", icon: "bar-chart-3" },
  { key: "settings", label: "Agency Settings", icon: "settings" },
];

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
  const [section, setSection] = useState(activeSection || "overview");
  const headerHidden = useAutoHideHeader();
  const currentSection = activeSection ?? section;

  const isAgency = session && isAgencyRole(session.role);

  if (!isAgency) {
    return null;
  }

  const handleSelectSection = (key: string) => {
    setSection(key);
    if (setActiveSection) setActiveSection(key);
    setMobileNavOpen(false);
  };

  return (
    <div className="agency-shell">
      <header className={`topbar ${headerHidden ? "topbar-hidden" : ""}`}>
        <div className="container nav">
          <Link className="brand" href="/agency">
            <YuTaraLogo priority />
          </Link>
          <span className="checkout-badge">Agency Portal</span>
          <div className="nav-actions">
            <span className="nav-auth">
              <span className="muted">Signed in as {session.name}</span>
              <button className="button button-primary" onClick={logout}>
                Log out
              </button>
            </span>
            <button
              type="button"
              className="icon-button nav-toggle"
              aria-label="Open menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>

      {mobileNavOpen && (
        <div
          className="header-mobile-backdrop"
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      {mobileNavOpen && (
        <div className="header-mobile-drawer" role="dialog" aria-label="Agency navigation">
          <div className="header-mobile-drawer-header">
            <div className="header-mobile-brand-group">
              <div className="header-mobile-brand">Agency Portal</div>
              <div className="header-mobile-user">{session.name}</div>
            </div>
            <button
              type="button"
              className="header-mobile-drawer-close"
              aria-label="Close menu"
              onClick={() => setMobileNavOpen(false)}
            >
              <X />
            </button>
          </div>
          <nav className="header-mobile-drawer-nav">
            {AGENCY_SECTIONS.map((item) => {
              const isActive = currentSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={isActive ? "drawer-nav-active" : undefined}
                  onClick={() => handleSelectSection(item.key)}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="header-mobile-drawer-footer">
            <button
              type="button"
              className="header-mobile-drawer-logout"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        </div>
      )}

      <div className="agency-body">
        <aside className="agency-sidebar">
          <div className="sidebar-section">
            <h3>Agency Workspace</h3>
            <nav>
              {AGENCY_SECTIONS.map((item) => {
                const isActive = currentSection === item.key;
                return (
                  <button
                    key={item.key}
                    className={isActive ? "active" : ""}
                    onClick={() => handleSelectSection(item.key)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        <main className="agency-main">
          {children}
        </main>
      </div>
    </div>
  );

  function X() {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    );
  }

  function Menu() {
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    );
  }

  function logout() {
    clearStoredSession();
    setStoredTheme("light");
    window.location.replace("/");
  }
}
