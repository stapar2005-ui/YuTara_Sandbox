"use client";

import { useState } from "react";
import {
  Bell,
  CircleUserRound,
  Menu,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { YuTaraLogo } from "./YuTaraLogo";
import { DemoUser, logoutSession } from "@/lib/demo-auth";
import { setStoredTheme } from "@/lib/theme";
import { useAutoHideHeader } from "@/lib/use-auto-hide-header";

interface AppHeaderProps {
  session: DemoUser | null;
  pageTitle: string;
  showSearch?: boolean;
  onSearch?: (query: string) => void;
  isAgency?: boolean;
}

export function AppHeader({
  session,
  pageTitle,
  showSearch = true,
  onSearch,
  isAgency = false,
}: AppHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const headerHidden = useAutoHideHeader();
  const isAdmin = session?.role === "ADMIN";
  const dashboardHref = isAdmin
    ? "/?view=admin"
    : isAgency
      ? "/agency"
      : "/marketplace";
  const dashboardLabel = isAdmin
    ? "Admin Console"
    : isAgency
      ? "Reviewer Workspace (Demo)"
      : "Marketplace";

  const handleLogout = async () => {
    await logoutSession();
    setStoredTheme("light");
    setMobileNavOpen(false);
    setAccountMenuOpen(false);
    setNotifOpen(false);
    window.location.replace("/");
  };

  return (
    <>
      <header
        className={`app-header ${headerHidden ? "header-hidden" : ""}`}
      >
        <div className="app-header-inner">
          <div className="app-header-left">
            {!session && (
              <button
                type="button"
                className="header-brand"
                onClick={() => router.push("/")}
              >
                <YuTaraLogo priority />
              </button>
            )}
            {session && (
              <button
                type="button"
                className="header-brand"
                onClick={() => router.push(dashboardHref)}
              >
                <YuTaraLogo priority />
              </button>
            )}
            <div className="header-page-title">{pageTitle}</div>
          </div>
          <div className="app-header-center">
            {showSearch && (
              <div className="header-search">
                <Search size={16} aria-hidden="true" />
                <input
                  className="header-search-input"
                  type="text"
                  aria-label="Search properties"
                  placeholder="Search properties…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && onSearch) {
                      onSearch(query);
                    }
                  }}
                />
                {query && (
                  <button
                    type="button"
                    className="header-search-clear"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      if (onSearch) onSearch("");
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="app-header-right">
            {session && (
              <>
                <div className="header-notif-wrap">
                  <button
                    type="button"
                    className="header-icon-btn"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    onClick={() => {
                      setNotifOpen((open) => !open);
                      setAccountMenuOpen(false);
                    }}
                  >
                    <Bell size={18} />
                  </button>
                  {notifOpen && (
                    <div className="header-notif-popover">
                      <div className="header-notif-header">
                        <span className="header-notif-title">Notifications</span>
                        <button
                          type="button"
                          className="header-notif-mark-all"
                          onClick={() => setNotifOpen(false)}
                        >
                          Mark all as read
                        </button>
                      </div>
                      <div className="header-notif-empty">
                        <p className="header-notif-empty-text">
                          No new notifications
                        </p>
                      </div>
                      <button
                        type="button"
                        className="header-notif-view-all"
                        onClick={() => {
                          setNotifOpen(false);
                          router.push("/notifications");
                        }}
                      >
                        View all notifications <span>→</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="header-account-trigger">
                  <button
                    type="button"
                    className="header-avatar-trigger"
                    aria-label="Account menu"
                    aria-expanded={accountMenuOpen}
                    onClick={() => {
                      setAccountMenuOpen((open) => !open);
                      setNotifOpen(false);
                    }}
                  >
                    <CircleUserRound size={20} aria-hidden="true" />
                  </button>
                  {accountMenuOpen && (
                    <div className="header-account-menu">
                      {isAdmin && (
                        <Link
                          href="/?view=admin"
                          className="header-account-menu-item"
                          onClick={() => setAccountMenuOpen(false)}
                        >
                          Land Listings
                        </Link>
                      )}
                      {!isAdmin && (
                        <Link
                          href={dashboardHref}
                          className="header-account-menu-item"
                          onClick={() => setAccountMenuOpen(false)}
                        >
                          {dashboardLabel}
                        </Link>
                      )}
                      {session.role === "USER" && (
                        <Link
                          href="/dashboard"
                          className="header-account-menu-item"
                          onClick={() => setAccountMenuOpen(false)}
                        >
                          My Properties
                        </Link>
                      )}
                      <button
                        type="button"
                        className="header-account-menu-item"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          router.push("/profile");
                        }}
                      >
                        Profile & Settings
                      </button>
                      <hr className="header-account-menu-divider" />
                      <button
                        type="button"
                        className="header-account-menu-item header-account-menu-logout"
                        onClick={handleLogout}
                      >
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {!session && (
              <span className="header-auth-links">
                <Link href="/login" className="header-link ghost">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="header-link primary"
                >
                  Get started
                </Link>
              </span>
            )}
            <button
              type="button"
              className="header-mobile-toggle"
              aria-label="Open menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((o) => !o)}
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {mobileNavOpen && (
        <button
          type="button"
          className="header-mobile-backdrop"
          aria-label="Close navigation menu"
          style={{ width: "100%", height: "100%", border: 0, padding: 0 }}
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      {mobileNavOpen && (
        <div className="header-mobile-drawer" role="dialog" aria-label="Navigation menu">
          <div className="header-mobile-drawer-header">
            <div className="header-mobile-brand-group">
              <div className="header-mobile-brand">
                {isAdmin ? "Admin Workspace" : isAgency ? "Agency Portal" : session ? "My YuTara" : "YuTara"}
              </div>
              {session && (
                <div className="header-mobile-user">{session.name}</div>
              )}
            </div>
            <button
              type="button"
              className="header-mobile-drawer-close"
              aria-label="Close menu"
              onClick={() => setMobileNavOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
          <nav className="header-mobile-drawer-nav">
            {!session ? (
              <>
                <Link href="/" className={pathname === "/" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  Home
                </Link>
                <Link href="/marketplace" className={pathname === "/marketplace" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  Marketplace
                </Link>
                <Link href="/about" className={pathname === "/about" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  About Us
                </Link>
                <Link href="/services" className={pathname === "/services" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  Services Offered
                </Link>
                <Link href="/contact" className={pathname === "/contact" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  Contact Us
                </Link>
                <div className="mobile-nav-actions">
                  <Link className="mobile-nav-login" href="/login" onClick={() => setMobileNavOpen(false)}>
                    Log in
                  </Link>
                  <Link className="mobile-nav-register" href="/register" onClick={() => setMobileNavOpen(false)}>
                    Register
                  </Link>
                </div>
              </>
            ) : (
              <>
                {isAdmin && (
                  <>
                    <Link href="/?view=admin#land-listings" className={pageTitle === "Land Listings" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                      Land Listings
                    </Link>
                    <Link href="/?view=admin#user-registrations" onClick={() => setMobileNavOpen(false)}>
                      User Registrations
                    </Link>
                  </>
                )}
                {!isAdmin && (
                  <Link href={dashboardHref} className={pathname === dashboardHref || (dashboardHref === "/marketplace" && pageTitle === "Marketplace") ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                    {dashboardLabel}
                  </Link>
                )}
                {session.role === "USER" && (
                  <Link href="/dashboard" className={pathname === "/dashboard" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                    My Properties
                  </Link>
                )}
                {session.role === "USER" && (
                  <Link href="/marketplace/map" className={pathname === "/marketplace/map" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                    Map View
                  </Link>
                )}
                {!isAdmin && !isAgency && (
                  <>
                    <Link href="/saved-lands" className={pathname === "/saved-lands" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                      Saved Lands
                    </Link>
                    <Link href="/inquiries" className={pathname === "/inquiries" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                      Inquiries
                    </Link>
                    <Link href="/bookings" className={pathname === "/bookings" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                      Site Visits
                    </Link>
                    <Link href="/transactions" className={pathname === "/transactions" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                      Progress Tracker
                    </Link>
                  </>
                )}
                {!isAdmin && isAgency && (
                  <Link href="/marketplace" className={pathname === "/marketplace" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                    Marketplace
                  </Link>
                )}
                {!isAdmin && (
                  <>
                    {!isAgency && (
                      <Link href="/?view=seller" className={pageTitle === "Sell Land" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                        Sell Land
                      </Link>
                    )}
                  </>
                )}
                <Link href="/notifications" className={pathname === "/notifications" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  Notifications
                </Link>
                <Link href="/profile" className={pathname === "/profile" ? "drawer-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                  Profile & Settings
                </Link>
              </>
            )}
          </nav>
          {session && (
            <div className="header-mobile-drawer-footer">
              <button
                type="button"
                className="header-mobile-drawer-logout"
                onClick={handleLogout}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
