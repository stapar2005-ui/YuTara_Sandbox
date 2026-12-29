"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Menu, X, ChevronRight } from "lucide-react";
import { YuTaraLogo } from "./YuTaraLogo";
import { DemoUser, logoutSession } from "@/lib/demo-auth";
import { setStoredTheme } from "@/lib/theme";
import {
  readNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
  type Notification,
} from "@/lib/notification-service";
import { useAutoHideHeader } from "@/lib/use-auto-hide-header";

export function AppNav({ session }: { session: DemoUser | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const headerHidden = useAutoHideHeader();

  useEffect(() => {
    const sync = async () => {
      if (session?.email) {
        const c = await unreadCount(session.email);
        setCount(c);
        const notifs = await readNotifications(session.email);
        setNotifications(notifs);
      }
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", sync);
    };
  }, [session]);

  const isAgency = session?.role.startsWith("AGENCY") ?? false;
  const isAdmin = session?.role === "ADMIN";
  const workspaceHref = isAdmin ? "/?view=admin#land-listings" : isAgency ? "/agency" : "/marketplace";
  const workspaceLabel = isAdmin
    ? "Admin Console"
    : isAgency
      ? "Reviewer Workspace (Demo)"
      : "My YuTara";

  async function handleMarkRead(id: string) {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setCount((c) => Math.max(0, c - 1));
  }

  async function logout() {
    await logoutSession();
    setStoredTheme("light");
    window.location.replace("/");
  }

  return (
    <>
    <header className={`topbar ${headerHidden ? "topbar-hidden" : ""}`}>
      <div className="container nav">
        <Link className="brand" href="/">
          <YuTaraLogo priority />
        </Link>
        <nav className="public-site-links" aria-label="Public pages">
          <Link href="/" className={pathname === "/" ? "nav-active" : ""}>Home</Link>
          {!isAdmin && (
            <>
              <Link href="/marketplace" className={pathname === "/marketplace" ? "nav-active" : ""}>Marketplace</Link>
              <Link href="/marketplace/map" className={pathname === "/marketplace/map" ? "nav-active" : ""}>Map View</Link>
            </>
          )}
          <Link href="/about" className={pathname === "/about" ? "nav-active" : ""}>About Us</Link>
          <Link href="/services" className={pathname === "/services" ? "nav-active" : ""}>Services Offered</Link>
          <Link href="/contact" className={pathname === "/contact" ? "nav-active" : ""}>Contact Us</Link>
        </nav>
        <div className="nav-actions">
          {session ? (
            <>
              <div className="notif-wrap">
                <button
                  type="button"
                  className="icon-button notif-trigger relative"
                  aria-label={`${isAgency ? "Agency Notifications" : "Notifications"} (${count})`}
                  aria-expanded={notifOpen}
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    if (notifications.length === 0 && session?.email) {
                      setNotifLoading(true);
                      readNotifications(session.email).then((notifs) => {
                        setNotifications(notifs);
                        setNotifLoading(false);
                      });
                    }
                  }}
                >
                  <Bell size={19} />
                  {count > 0 && <span className="notif-badge">{count}</span>}
                </button>
                {notifOpen && (
                  <div className="notif-popover">
                    <div className="notif-popover-header">
                      <h3 style={{ margin: 0, fontSize: "0.875rem", color: "var(--foreground)" }}>
                        {isAgency ? "Agency Notifications" : "Notifications"}
                      </h3>
                      <button
                        type="button"
                        className="notif-mark-all"
                        onClick={() => {
                          if (session?.email) {
                            markAllNotificationsRead(session.email).then(() => {
                              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                              setCount(0);
                              setNotifOpen(false);
                            });
                          }
                        }}
                      >
                        Mark all as read
                      </button>
                    </div>
                    {notifLoading ? (
                      <div className="notif-loading">Loading…</div>
                    ) : notifications.length === 0 ? (
                      <div className="notif-empty">
                        <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.85rem" }}>
                          No new notifications
                        </p>
                      </div>
                    ) : (
                      <div className="notif-list">
                        {notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            className={`notif-item ${!n.isRead ? "notif-item-unread" : ""}`}
                            style={{ width: "100%", textAlign: "left" }}
                            onClick={() => {
                              if (!n.isRead && session?.email) {
                                handleMarkRead(n.id);
                              }
                              setNotifOpen(false);
                              if (n.actionUrl) router.push(n.actionUrl);
                            }}
                          >
                            <span className="notif-item-content">
                              <strong style={{ display: "block", fontSize: "0.85rem", color: "var(--foreground)" }}>
                                {n.title}
                              </strong>
                              <span style={{ display: "block", margin: "2px 0 0", fontSize: "0.78rem", color: "var(--muted)" }}>
                                {n.description}
                              </span>
                            </span>
                            <span
                              className="notif-item-time"
                              style={{ fontSize: "0.7rem", color: "var(--muted)" }}
                            >
                              {new Date(n.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                            </span>
                          </button>
                        ))}
                        {notifications.length > 8 && (
                          <button
                            type="button"
                            className="notif-view-all"
                            style={{ display: "flex", alignItems: "center", gap: 4 }}
                            onClick={() => {
                              setNotifOpen(false);
                              router.push(isAgency ? "/agency" : "/dashboard");
                            }}
                          >
                            <span>View all notifications</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <span className="nav-auth">
                <Link
                  className="button button-ghost"
                  href={workspaceHref}
                >
                  {workspaceLabel}
                </Link>
                {session.role === "USER" && (
                  <Link className="button button-ghost" href="/dashboard">
                    My Properties
                  </Link>
                )}
                <button type="button" className="button button-primary" onClick={logout}>
                  Log out
                </button>
              </span>
            </>
          ) : (
            <span className="nav-auth">
              <Link className="button button-ghost" href="/login">
                Log in
              </Link>
              <Link className="button button-primary" href="/register">
                Register
              </Link>
            </span>
          )}
          <button
            type="button"
            className="icon-button nav-toggle"
            aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {mobileNavOpen && (
        <div className="mobile-nav" role="menu">
          <Link href="/" className={pathname === "/" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
            Home
          </Link>
          {!isAdmin && (
            <>
              <Link href="/marketplace" className={pathname === "/marketplace" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                Marketplace
              </Link>
              <Link href="/marketplace/map" className={pathname === "/marketplace/map" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                Map View
              </Link>
            </>
          )}
          <Link href="/about" className={pathname === "/about" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
            About Us
          </Link>
          <Link href="/services" className={pathname === "/services" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
            Services Offered
          </Link>
          <Link href="/contact" className={pathname === "/contact" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
            Contact Us
          </Link>
          {session ? (
            <>
              {isAdmin && (
                <>
                  <Link href="/?view=admin#land-listings" onClick={() => setMobileNavOpen(false)}>
                    Land Listings
                  </Link>
                  <Link href="/?view=admin#user-registrations" onClick={() => setMobileNavOpen(false)}>
                    User Registrations
                  </Link>
                </>
              )}
              {!isAdmin && (
                <>
                  <Link
                    href={workspaceHref}
                    onClick={() => setMobileNavOpen(false)}
                  >
                    {workspaceLabel}
                  </Link>
                  {session.role === "USER" && (
                    <Link href="/dashboard" className={pathname === "/dashboard" ? "mobile-nav-active" : undefined} onClick={() => setMobileNavOpen(false)}>
                      My Properties
                    </Link>
                  )}
                </>
              )}
            </>
          ) : (
            <div className="mobile-nav-actions">
              <Link className="mobile-nav-login" href="/login" onClick={() => setMobileNavOpen(false)}>
                Log in
              </Link>
              <Link className="mobile-nav-register" href="/register" onClick={() => setMobileNavOpen(false)}>
                Register
              </Link>
            </div>
          )}
          {session && (
            <div className="mobile-nav-footer">
              <div className="mobile-nav-user">
                Signed in as {session.name}
              </div>
              <button
                type="button"
                className="mobile-nav-logout"
                onClick={() => {
                  logout();
                  setMobileNavOpen(false);
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
    {mobileNavOpen && (
      <button
        type="button"
        className="mobile-nav-backdrop"
        aria-label="Close navigation menu"
        style={{ width: "100%", height: "100%", border: 0, padding: 0 }}
        onClick={() => setMobileNavOpen(false)}
      />
    )}
    </>
  );
}
