"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarDays,
  CircleUserRound,
  Compass,
  FileCheck2,
  Heart,
  Map,
  MapPin,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UserCheck,
  X,
} from "lucide-react";
import {
  DemoUser,
  logoutSession,
  SESSION_EVENT,
  syncServerSession,
} from "@/lib/demo-auth";
import { readProperties, PROPERTIES_EVENT } from "@/lib/property-store";
import { notificationsFor } from "@/lib/notifications";
import { readProfile, UserProfile, writeProfile } from "@/lib/profile";
import {
  applyTheme,
  getStoredTheme,
  setStoredTheme,
  Theme,
} from "@/lib/theme";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { Reveal } from "@/components/Reveal";
import { AppLayout } from "@/components/AppLayout";
import { Modal } from "@/components/Modal";
import { MarketplaceView } from "@/components/MarketplaceView";
import { PropertyDetailView } from "@/components/PropertyDetailView";
import { SellLandView, SellerTab } from "@/components/SellLandView";
import { AdminView } from "@/components/AdminView";
import { SiteFooter } from "@/components/SiteFooter";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { LoginRequiredModal } from "@/components/LoginRequiredModal";
import {
  activeProperties,
  isActiveListing,
  Property,
  RoadAccess,
} from "@/lib/marketplace";
import { PANABO_BARANGAYS } from "@/lib/yutara-config";
import { CORE_SERVICES, SITE_IDENTITY } from "@/lib/site-config";
import { apiRequestSiteVisit, apiSendInquiry } from "@/lib/api-client";

type View = "home" | "marketplace" | "property" | "seller" | "admin";

const FEATURED_CATEGORIES = [
  "All",
  "Residential",
  "Agricultural",
  "Commercial",
] as const;

type FeaturedCategory = (typeof FEATURED_CATEGORIES)[number];

function formatRoadAccessShort(roadAccess?: RoadAccess): string {
  switch (roadAccess) {
    case "NATIONAL_ROAD":
      return "National Road";
    case "BARANGAY_ROAD":
      return "Barangay Road";
    case "PRIVATE_ROAD":
      return "Private Road";
    default:
      return "Access on Inquiry";
  }
}

function ViewParamWatcher({
  onViewParam,
  onQueryParam,
}: {
  onViewParam: (param: string | null) => void;
  onQueryParam: (param: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const viewParam = searchParams.get("view");
  const queryParam = searchParams.get("q");
  useEffect(() => {
    onViewParam(viewParam);
  }, [viewParam, onViewParam]);
  useEffect(() => {
    if (queryParam !== null) {
      onQueryParam(queryParam);
    }
  }, [queryParam, onQueryParam]);
  return null;
}

function ServiceCardIcon({ id }: { id: string }) {
  switch (id) {
    case "find-properties":
      return <Search size={20} />;
    case "document-review":
      return <FileCheck2 size={20} />;
    case "site-visits":
      return <CalendarDays size={20} />;
    case "progress-tracking":
      return <Activity size={20} />;
    case "account-setup":
      return <UserCheck size={20} />;
    default:
      return <Map size={20} />;
  }
}

export default function Home() {
  const router = useRouter();
  const [view, setView] = useState<View>("home");
  const [properties, setProperties] = useState<Property[]>(activeProperties);
  const [notifications, setNotifications] = useState({
    inquiries: 0,
    bookings: 0,
    total: 0,
  });
  const [profile, setProfile] = useState<UserProfile>({});
  const [profileDraft, setProfileDraft] = useState<UserProfile>({});
  const [session, setSession] = useState<DemoUser | null>(null);
  const [selected, setSelected] = useState<Property | null>(null);
  const [saved, setSaved] = useState<number[]>([]);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryMessage, setInquiryMessage] = useState(
    "Hello, I am interested in this Panabo City listing and would like to know more about its availability and documents.",
  );
  const [toast, setToast] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sellerTab, setSellerTab] = useState<SellerTab>("listings");
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All types");
  const [sort, setSort] = useState("Recommended");
  const [barangay, setBarangay] = useState("All barangays");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [featuredCategory, setFeaturedCategory] =
    useState<FeaturedCategory>("All");
  const [scrolled, setScrolled] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      const stored = await getStoredTheme();
      applyTheme(stored);
      setTheme(stored);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const refreshPublicListings = useCallback(async () => {
    const data = await readProperties();
    setProperties(data.filter(isActiveListing));
  }, []);

  useEffect(() => {
    const syncAll = async () => {
      const next = await syncServerSession();
      setSession(next);

      const requested = new URLSearchParams(window.location.search).get(
        "view",
      ) as View | null;
      if (requested === "admin" && next?.role === "ADMIN") {
        setView("admin");
      } else if (requested === "marketplace") {
        if (next?.role === "ADMIN") {
          setView("admin");
          router.replace("/?view=admin#land-listings");
        } else {
          setView("marketplace");
        }
      } else if (requested === "seller") {
        if (next) setView("seller");
      }

      if (next?.email) {
        const [props, prof] = await Promise.all([
          readProperties(),
          readProfile(next.email),
        ]);
        setProperties(props.filter(isActiveListing));
        setProfile(prof);
        setNotifications(await notificationsFor(next.email, props));
      } else {
        setProfile({});
        await refreshPublicListings();
      }

      try {
        const raw = window.localStorage.getItem("yutara-saved");
        const parsed = raw ? JSON.parse(raw) : [];
        setSaved(Array.isArray(parsed) ? parsed : []);
      } catch {
        setSaved([]);
      }
    };

    const timer = window.setTimeout(() => {
      void syncAll();
    }, 0);
    window.addEventListener("storage", syncAll);
    window.addEventListener(SESSION_EVENT, syncAll);
    window.addEventListener(PROPERTIES_EVENT, refreshPublicListings);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", syncAll);
      window.removeEventListener(SESSION_EVENT, syncAll);
      window.removeEventListener(PROPERTIES_EVENT, refreshPublicListings);
    };
  }, [router, refreshPublicListings]);

  useEffect(() => {
    setStoredTheme(theme);
  }, [theme]);

  const toggleSave = (id: number) => {
    const next = saved.includes(id)
      ? saved.filter((item) => item !== id)
      : [...saved, id];
    setSaved(next);
    try {
      window.localStorage.setItem("yutara-saved", JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast(
      saved.includes(id)
        ? "Removed from saved properties"
        : "Saved to your properties",
    );
  };

  const publicProperties = useMemo(
    () => properties.filter((property) => isActiveListing(property)),
    [properties],
  );

  const featuredCategoryCounts = useMemo(() => {
    const counts: Record<FeaturedCategory, number> = {
      All: publicProperties.length,
      Residential: 0,
      Agricultural: 0,
      Commercial: 0,
    };
    for (const property of publicProperties) {
      const cat = property.type || property.propertyType;
      if (
        cat === "Residential" ||
        cat === "Agricultural" ||
        cat === "Commercial"
      ) {
        counts[cat] += 1;
      }
    }
    return counts;
  }, [publicProperties]);

  const featuredListings = useMemo(() => {
    const matching =
      featuredCategory === "All"
        ? publicProperties
        : publicProperties.filter(
            (property) =>
              (property.type || property.propertyType) === featuredCategory,
          );
    return matching.slice(0, 6);
  }, [publicProperties, featuredCategory]);

  const filtered = useMemo(() => {
    const next = publicProperties.filter((property) => {
      const haystack = `${property.title} ${property.barangay} ${property.type || property.propertyType} ${property.description}`.toLowerCase();
      return (
        haystack.includes(query.toLowerCase()) &&
        (type === "All types" || (property.type || property.propertyType) === type) &&
        (barangay === "All barangays" || property.barangay === barangay) &&
        (!minPrice || property.price >= Number(minPrice)) &&
        (!maxPrice || property.price <= Number(maxPrice))
      );
    });
    return [...next].sort((a, b) =>
      sort === "Price: Low to High"
        ? a.price - b.price
        : sort === "Price: High to Low"
          ? b.price - a.price
          : sort === "Area: Largest First"
            ? b.area - a.area
            : sort === "Newest"
              ? b.id - a.id
              : Number(Boolean(b.promoted)) - Number(Boolean(a.promoted)),
    );
  }, [query, type, barangay, minPrice, maxPrice, sort, publicProperties]);

  const applyViewParam = useCallback(
    (requested: string | null) => {
      if (!requested || requested === "home") {
        setView("home");
        return;
      }
      if (requested === "marketplace") {
        if (session?.role === "ADMIN") {
          setView("admin");
          router.replace("/?view=admin#land-listings");
          return;
        }
        setView("marketplace");
        return;
      }
      if (requested === "admin" && session?.role === "ADMIN") {
        setView("admin");
        return;
      }
      if (requested === "seller") {
        if (!session) {
          void syncServerSession().then((u) => {
            if (!u) {
              router.push("/login?next=/?view=seller");
            } else {
              setSession(u);
              setView("seller");
            }
          });
          return;
        }
        setView("seller");
      }
    },
    [router, session],
  );

  const go = (next: View) => {
    if (next === "admin" && session?.role !== "ADMIN") return router.push("/login");
    if (next === "marketplace" && session?.role === "ADMIN") {
      setView("admin");
      router.replace("/?view=admin#land-listings");
      return;
    }
    if (next === "seller" && !session) return router.push("/login?next=/?view=seller");
    setView(next);
    setSelected(null);
    setAccountMenuOpen(false);
    if (typeof window !== "undefined") {
      const targetUrl = next === "home" ? "/" : `/?view=${next}`;
      window.history.replaceState(null, "", targetUrl);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openSeller = (target: SellerTab) => {
    if (!session) {
      router.push("/login?next=/?view=seller");
      return;
    }
    setSellerTab(target);
    setView("seller");
  };

  const handleLogout = async () => {
    await logoutSession();
    setStoredTheme("light");
    setTheme("light");
    setSession(null);
    setAccountMenuOpen(false);
    setMobileNavOpen(false);
    setSelected(null);
    setSellerTab("listings");
    setView("home");
    router.replace("/");
  };

  const marketplaceContent = (
    <MarketplaceView
      query={query}
      setQuery={setQuery}
      type={type}
      setType={setType}
      barangay={barangay}
      setBarangay={setBarangay}
      minPrice={minPrice}
      setMinPrice={setMinPrice}
      maxPrice={maxPrice}
      setMaxPrice={setMaxPrice}
      sort={sort}
      setSort={setSort}
      filtered={filtered}
      saved={saved}
      toggleSave={toggleSave}
      onOpen={(property) => router.push(`/marketplace/${property.id}`)}
      onSell={() => openSeller("new")}
      session={session}
    />
  );

  return (
    <div className="app-shell">
      <Suspense fallback={null}>
        <ViewParamWatcher
          onViewParam={applyViewParam}
          onQueryParam={(nextQuery) => {
            if (nextQuery !== null) {
              setQuery(nextQuery);
            }
          }}
        />
      </Suspense>

      {(view === "home" || !session) && view !== "admin" && (
        <nav className={`public-nav ${view === "home" ? "public-nav-transparent" : ""} ${scrolled ? "scrolled" : ""} ${mobileNavOpen ? "mobile-nav-open" : ""}`}>
          <div className="public-nav-inner">
            <div className="public-nav-left">
              <button
                type="button"
                className="public-brand"
                onClick={() => {
                  setView("home");
                  router.replace("/");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <YuTaraLogo priority />
              </button>
            </div>
            <div className="public-nav-center">
              <Link
                href="/"
                className={`public-nav-link ${view === "home" ? "active" : ""}`}
                onClick={(event) => {
                  event.preventDefault();
                  setView("home");
                  router.replace("/");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Home
              </Link>
              {session?.role !== "ADMIN" && (
                <>
                  <Link
                    href="/marketplace"
                    className={`public-nav-link ${view === "marketplace" ? "active" : ""}`}
                    onClick={(event) => {
                      event.preventDefault();
                      go("marketplace");
                    }}
                  >
                    Marketplace
                  </Link>
                  <Link href="/marketplace/map" className="public-nav-link">
                    Map View
                  </Link>
                </>
              )}
              <Link href="/about" className="public-nav-link">
                About Us
              </Link>
              <Link href="/services" className="public-nav-link">
                Services Offered
              </Link>
              <Link href="/contact" className="public-nav-link">
                Contact Us
              </Link>
            </div>
            <div className="public-nav-right">
              {!session && (
                <span className="header-auth-links">
                  <Link href="/login" className="header-link home-login-button">
                    Log in
                  </Link>
                  <Link href="/register" className="header-link home-register-button">
                    Register
                  </Link>
                </span>
              )}
              {session && (
                <>
                  <Link
                    className="header-link ghost workspace-header-link"
                    href={
                      session.role === "ADMIN"
                        ? "/?view=admin#land-listings"
                        : session.role.startsWith("AGENCY")
                          ? "/agency"
                          : "/marketplace"
                    }
                  >
                    {session.role === "ADMIN"
                      ? "Admin Console"
                      : session.role.startsWith("AGENCY")
                        ? "Reviewer Workspace"
                        : "My YuTara"}
                  </Link>
                  <button
                    type="button"
                    className="icon-button notif-trigger"
                    aria-label={`Notifications (${notifications.total})`}
                    onClick={() => router.push("/notifications")}
                  >
                    <Bell size={19} />
                    {notifications.total > 0 && (
                      <span className="notif-badge">{notifications.total}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="menu-button account-trigger"
                    aria-label="Account menu"
                    onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  >
                    <CircleUserRound size={19} />
                  </button>
                  <button
                    type="button"
                    className="button button-danger"
                    onClick={() => void handleLogout()}
                  >
                    Log out
                  </button>
                  {accountMenuOpen && (
                    <div className="account-menu" role="menu">
                      {session.role === "USER" && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            router.push("/marketplace");
                          }}
                        >
                          Marketplace
                        </button>
                      )}
                      {session.role === "USER" && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            router.push("/dashboard");
                          }}
                        >
                          My Properties
                        </button>
                      )}
                      {session.role.startsWith("AGENCY") && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            router.push("/agency");
                          }}
                        >
                          Reviewer Workspace (Demo)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setProfileDraft({
                            name: profile.name ?? session.name,
                            bio: profile.bio ?? "",
                            avatar: profile.avatar ?? "",
                          });
                          setProfileOpen(true);
                        }}
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setSettingsOpen(true);
                        }}
                      >
                        Settings
                      </button>
                      {session.role === "ADMIN" && (
                        <button type="button" onClick={() => go("admin")}>
                          Admin Console
                        </button>
                      )}
                      <hr />
                      <button type="button" onClick={() => void handleLogout()}>
                        Log out
                      </button>
                    </div>
                  )}
                </>
              )}
              <button
                type="button"
                className="icon-button nav-toggle"
                aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((o) => !o)}
              >
                {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </nav>
      )}

      {mobileNavOpen && (view === "home" || !session) && (
        <>
          <div
            className="mobile-nav-backdrop"
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="mobile-nav" role="menu">
            <button
              type="button"
              className={view === "home" ? "mobile-nav-active" : undefined}
              onClick={() => {
                setMobileNavOpen(false);
                setView("home");
                router.replace("/");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Home
            </button>
            {session?.role !== "ADMIN" && (
              <button
                type="button"
                className={view === "marketplace" ? "mobile-nav-active" : undefined}
                onClick={() => {
                  setMobileNavOpen(false);
                  go("marketplace");
                }}
              >
                Marketplace
              </button>
            )}
            {session?.role !== "ADMIN" && (
              <Link href="/marketplace/map" onClick={() => setMobileNavOpen(false)}>
                Map View
              </Link>
            )}
            {session?.role === "USER" && (
              <Link href="/dashboard" onClick={() => setMobileNavOpen(false)}>
                My Properties
              </Link>
            )}
            {session?.role.startsWith("AGENCY") && (
              <Link href="/agency" onClick={() => setMobileNavOpen(false)}>
                Reviewer Workspace (Demo)
              </Link>
            )}
            {session?.role === "ADMIN" && (
              <Link href="/?view=admin#land-listings" onClick={() => setMobileNavOpen(false)}>
                Admin Console
              </Link>
            )}
            <Link href="/about" onClick={() => setMobileNavOpen(false)}>About Us</Link>
            <Link href="/services" onClick={() => setMobileNavOpen(false)}>Services Offered</Link>
            <Link href="/contact" onClick={() => setMobileNavOpen(false)}>Contact Us</Link>
            <Link href="/privacy" onClick={() => setMobileNavOpen(false)}>Privacy Notice</Link>
            {!session && (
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
                <div className="mobile-nav-user">Signed in as {session.name}</div>
                <button
                  type="button"
                  className="mobile-nav-logout"
                  onClick={() => void handleLogout()}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {view === "home" && (
        <>
          <section className="hero-section fade-up hero-transparent">
            <div
              className="hero-bg"
              style={{
                backgroundImage: `url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85")`,
              }}
            />
            <div className="hero-overlay" />
            <div className="hero-contour-layer" aria-hidden="true" />
            <div className="hero-grain-layer" aria-hidden="true" />
            <div className="hero-content hero-content-left">
              <div className="hero-eyebrow">
                Panabo City · {SITE_IDENTITY.tagline}
              </div>
              <h1 className="hero-heading">
                Find and compare land in Panabo City.
                <br />
                <em>Discover it with YuTara.</em>
              </h1>
              <p className="hero-subhead">{SITE_IDENTITY.serviceDescription}</p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary hero-cta-primary"
                  onClick={() => go("marketplace")}
                >
                  Explore Properties <ArrowRight size={16} />
                </button>
                <Link
                  className="btn btn-outline hero-cta-secondary"
                  href="/marketplace/map"
                >
                  <Compass size={16} /> Explore Map
                </Link>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
                >
                  How It Works
                </button>
              </div>
              <div className="hero-trust">
                Pre-publication document review • Direct seller connection • No payments in Demo
              </div>
              <div className="hero-stats-row">
                <div className="hero-stat-item">
                  <strong>{publicProperties.length}</strong>
                  <span>Published sample lots</span>
                </div>
                <div className="hero-stat-item">
                  <strong>{PANABO_BARANGAYS.length}</strong>
                  <span>Panabo barangays</span>
                </div>
                <div className="hero-stat-item">
                  <strong>₱0</strong>
                  <span>Free listing fee</span>
                </div>
              </div>
            </div>
            <div className="hero-coord-strip" aria-hidden="true">
              <span>PANABO CITY · DAVAO DEL NORTE</span>
              <span>DEMO SANDBOX</span>
            </div>
          </section>

          <section className="search-preview-section fade-up">
            <Reveal className="search-preview-container">
              <div className="search-preview-card">
                <div>
                  <div className="search-preview-header">
                    <div className="quick-pills-row" style={{ marginBottom: 0 }}>
                      {["All types", "Residential", "Agricultural", "Commercial"].map(
                        (option) => (
                          <button
                            key={option}
                            type="button"
                            className={`quick-pill ${type === option ? "active" : ""}`}
                            aria-pressed={type === option}
                            onClick={() => setType(option)}
                          >
                            {option === "All types" ? "All Lots" : option}
                          </button>
                        ),
                      )}
                    </div>
                    <span className="search-preview-count">
                      {filtered.length}{" "}
                      {filtered.length === 1 ? "sample lot" : "sample lots"}
                    </span>
                  </div>
                  <div className="search-preview-form">
                    <input
                      className="search-preview-input"
                      placeholder="Location or barangay"
                      aria-label="Location or barangay"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    <select
                      className="search-preview-select"
                      aria-label="Property type"
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                    >
                      <option value="All types">Any property type</option>
                      <option value="Residential">Residential</option>
                      <option value="Agricultural">Agricultural</option>
                      <option value="Commercial">Commercial</option>
                    </select>
                    <input
                      className="search-preview-input"
                      placeholder="Min budget (₱)"
                      aria-label="Minimum budget in pesos"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      inputMode="numeric"
                    />
                    <input
                      className="search-preview-input"
                      placeholder="Max budget (₱)"
                      aria-label="Maximum budget in pesos"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      inputMode="numeric"
                    />
                    <button
                      type="button"
                      className="search-preview-btn"
                      onClick={() => go("marketplace")}
                    >
                      Search Properties
                    </button>
                  </div>
                </div>
                <div
                  className="search-preview-image"
                  role="img"
                  aria-label="Sunlit agricultural farmland in Panabo City (illustrative demo photo)"
                  style={{
                    backgroundImage: `url("/images/lots/agri-farmland.jpg")`,
                  }}
                >
                  <div className="search-preview-coord">
                    Panabo City · Sample Discovery
                  </div>
                </div>
              </div>
            </Reveal>
          </section>

          <section className="features-section fade-up" id="features">
            <div className="container">
              <Reveal className="section-heading">
                <div>
                  <div className="eyebrow">Platform Services</div>
                  <h2>Practical tools for buyers and sellers.</h2>
                  <p>
                    Clear property details, document review visibility, and
                    direct connection in Panabo City.
                  </p>
                </div>
                <Link href="/services" className="btn btn-ghost btn-sm">
                  View Services <ArrowRight size={15} />
                </Link>
              </Reveal>
              <div className="features-grid">
                {CORE_SERVICES.map((service, index) => (
                  <Reveal key={service.id} delay={index * 45}>
                    <Link href={service.href} className="feature-card">
                      <div className="feature-card-top">
                        <div className="feature-icon">
                          <ServiceCardIcon id={service.id} />
                        </div>
                        <span className="feature-index" aria-hidden="true">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="feature-heading">{service.title}</h3>
                      <p className="feature-text">{service.summary}</p>
                      <span className="feature-card-link">
                        {service.id === "find-properties"
                          ? "Browse lots"
                          : service.id === "document-review"
                            ? "See checklist"
                            : service.id === "site-visits"
                              ? "Request a visit"
                              : service.id === "progress-tracking"
                                ? "View milestones"
                                : service.id === "account-setup"
                                  ? "Create free account"
                                  : "Open map view"}
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          <section className="process-section fade-up">
            <div className="container">
              <Reveal className="section-heading">
                <div>
                  <div className="eyebrow">How Publication Works</div>
                  <h2>Structured review before publication.</h2>
                  <p>
                    Every submitted listing remains private until required
                    checklist records pass review.
                  </p>
                </div>
              </Reveal>
              <div className="process-steps">
                <Reveal delay={40} className="process-step">
                  <div className="process-connector" aria-hidden="true" />
                  <div className="process-step-number">01</div>
                  <h3 className="process-step-title">Submit Details</h3>
                  <p className="process-step-text">
                    Sellers enter Panabo lot details, ownership standing, and
                    sample checklist records.
                  </p>
                </Reveal>
                <Reveal delay={100} className="process-step">
                  <div className="process-connector" aria-hidden="true" />
                  <div className="process-step-number">02</div>
                  <h3 className="process-step-title">Document Review</h3>
                  <p className="process-step-text">
                    An assigned reviewer checks completeness and flags any
                    missing items before approval.
                  </p>
                </Reveal>
                <Reveal delay={160} className="process-step">
                  <div className="process-connector" aria-hidden="true" />
                  <div className="process-step-number">03</div>
                  <h3 className="process-step-title">Connect &amp; Visit</h3>
                  <p className="process-step-text">
                    Buyers compare published listings, message sellers, and
                    request non-binding site visits.
                  </p>
                </Reveal>
                <Reveal delay={220} className="process-step">
                  <div className="process-connector" aria-hidden="true" />
                  <div className="process-step-number">04</div>
                  <h3 className="process-step-title">Confirm Officially</h3>
                  <p className="process-step-text">
                    Verify titles and transfers directly with government offices
                    and qualified professionals.
                  </p>
                </Reveal>
              </div>
            </div>
          </section>

          <section
            className="featured-lands-section home-featured-lands fade-up"
            id="featured-lands"
          >
            <div className="container">
              <Reveal className="section-heading featured-section-heading">
                <div className="featured-heading-copy">
                  <div className="eyebrow">
                    Published Sample Listings · Demo
                  </div>
                  <h2>Land in Panabo City.</h2>
                  <p>
                    Open any listing to inspect lot details, barangay reference
                    map, and demo document review status.
                  </p>
                </div>
                <div className="featured-toolbar">
                  <div
                    className="featured-filter-bar"
                    role="group"
                    aria-label="Filter sample listings by land category"
                  >
                    {FEATURED_CATEGORIES.map((category) => {
                      const isActive = featuredCategory === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          className={`featured-filter-pill ${isActive ? "active" : ""}`}
                          aria-pressed={isActive}
                          onClick={() => setFeaturedCategory(category)}
                        >
                          <span>{category}</span>
                          <span className="featured-filter-count">
                            {featuredCategoryCounts[category]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <Link
                    href="/marketplace/map"
                    className="btn btn-ghost btn-sm featured-map-link"
                  >
                    <Compass size={15} aria-hidden="true" /> Open Map
                  </Link>
                </div>
              </Reveal>

              {featuredListings.length === 0 ? (
                <div className="featured-empty-state">
                  <p>
                    No published sample {featuredCategory.toLowerCase()} lots
                    are currently available in this preview.
                  </p>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setFeaturedCategory("All")}
                  >
                    Show All Sample Listings
                  </button>
                </div>
              ) : (
                <div className="featured-grid">
                  {featuredListings.map((property) => {
                    const isSaved = saved.includes(property.id);
                    const propertyType =
                      property.type || property.propertyType || "Land";
                    const pricePerSqm =
                      property.area > 0
                        ? Math.round(property.price / property.area)
                        : 0;
                    return (
                      <article
                        key={property.id}
                        className="featured-land-card"
                      >
                        <div className="featured-media">
                          <div
                            className="featured-image"
                            role="img"
                            aria-label={`${property.title} (illustrative demo photo)`}
                          >
                            <Image
                              src={property.image}
                              alt=""
                              aria-hidden="true"
                              fill
                              unoptimized
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              className="featured-photo"
                              style={{
                                objectPosition:
                                  property.imagePosition || "center",
                              }}
                            />
                          </div>
                          <div
                            className="featured-media-scrim"
                            aria-hidden="true"
                          />
                          <div className="featured-badges-top">
                            {property.promoted && (
                              <span className="featured-badge">
                                Panabo Highlight
                              </span>
                            )}
                            <span className="featured-type">
                              {propertyType}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="featured-save"
                            aria-pressed={isSaved}
                            aria-label={
                              isSaved
                                ? "Remove saved property"
                                : "Save property"
                            }
                            onClick={() => toggleSave(property.id)}
                          >
                            <Heart
                              size={17}
                              fill={isSaved ? "currentColor" : "none"}
                              aria-hidden="true"
                            />
                          </button>
                          <span className="featured-doc-pill">
                            <ShieldCheck size={13} aria-hidden="true" />
                            <span>Demo doc reviewed</span>
                          </span>
                        </div>
                        <div className="featured-body">
                          <p className="featured-location">
                            <MapPin size={14} aria-hidden="true" />
                            <span>
                              Barangay {property.barangay}, {property.city}
                            </span>
                          </p>
                          <h3 className="featured-title">{property.title}</h3>
                          <div className="featured-meta">
                            <div className="featured-meta-col">
                              <span className="featured-price">
                                ₱{property.price.toLocaleString("en-PH")}
                              </span>
                              <span className="featured-price-sqm">
                                ₱{pricePerSqm.toLocaleString("en-PH")} / sqm
                              </span>
                            </div>
                            <div className="featured-meta-col">
                              <span className="featured-area">
                                {property.area.toLocaleString("en-PH")} sqm
                              </span>
                              <span className="featured-road-access">
                                {formatRoadAccessShort(property.roadAccess)}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="featured-btn"
                            onClick={() =>
                              router.push(`/marketplace/${property.id}`)
                            }
                          >
                            <span>View Lot Details</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="featured-footer-cta">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => go("marketplace")}
                >
                  Browse All {publicProperties.length} Sample Listings{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="featured-disclaimer-wrap">
                <DocumentDisclaimer compact />
              </div>
            </div>
          </section>

          <section className="cta-section fade-up">
            <div className="cta-decoration" aria-hidden="true" />
            <Reveal className="cta-content">
              <h2 className="cta-heading">Explore the Panabo sandbox.</h2>
              <p className="cta-text">
                Compare sample listings, test the 4-step submission review gate,
                or list your Panabo land for free.
              </p>
              <div className="cta-actions">
                <button
                  type="button"
                  className="cta-btn"
                  onClick={() => go("marketplace")}
                >
                  Explore Properties <ArrowRight size={16} aria-hidden="true" />
                </button>
                <Link className="btn btn-outline" href="/services">
                  100% Free Listing Details
                </Link>
              </div>
            </Reveal>
          </section>

          <SiteFooter />
        </>
      )}

      {view === "marketplace" &&
        (session ? (
          <AppLayout
            session={session}
            pageTitle="Marketplace"
            showSearch={false}
            activeSectionOverride="marketplace"
          >
            <div className="workspace-marketplace">{marketplaceContent}</div>
          </AppLayout>
        ) : (
          <main className="public-marketplace-content">{marketplaceContent}</main>
        ))}

      {view === "property" && selected && (
        <PropertyDetailView
          property={selected}
          saved={saved.includes(selected.id)}
          owned={Boolean(session?.email && selected.sellerEmail === session.email)}
          onSave={() => toggleSave(selected.id)}
          onBack={() => {
            setView("marketplace");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onContact={() => {
            if (!session) {
              setLoginPromptOpen(true);
            } else {
              setInquiryOpen(true);
            }
          }}
          onRequestBooking={async () => {
            if (!session) {
              setLoginPromptOpen(true);
              return;
            }
            const res = await apiRequestSiteVisit({
              propertyId: selected.id,
              message: "Requesting a non-binding site visit.",
            });
            showToast(res.ok ? res.data?.message || "Site-visit request sent." : res.error || "Failed.");
          }}
        />
      )}

      {view === "seller" && session && (
        <AppLayout session={session} pageTitle="Sell Land" showSearch={false}>
          <SellLandView
            tab={sellerTab}
            setTab={setSellerTab}
            sellerEmail={session.email}
            onBack={() => setView("marketplace")}
            onListingsChanged={() => void refreshPublicListings()}
          />
        </AppLayout>
      )}

      {view === "admin" && session?.role === "ADMIN" && (
        <AppLayout
          session={session}
          isAgency={false}
          pageTitle="Admin Console"
          showSearch={false}
        >
          <AdminView />
        </AppLayout>
      )}

      {loginPromptOpen && (
        <LoginRequiredModal
          nextPath={selected ? `/marketplace/${selected.id}` : "/marketplace"}
          onClose={() => setLoginPromptOpen(false)}
        />
      )}

      {inquiryOpen && selected && (
        <Modal title="Contact seller" onClose={() => setInquiryOpen(false)}>
          <p className="muted">
            Send a direct inquiry about <strong>{selected.title}</strong>.
          </p>
          <div className="form-grid">
            <label>
              Your message
              <textarea
                className="form-input form-textarea"
                value={inquiryMessage}
                onChange={(e) => setInquiryMessage(e.target.value)}
              />
            </label>
          </div>
          <div className="modal-foot">
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setInquiryOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={async () => {
                const res = await apiSendInquiry(selected.id, inquiryMessage.trim());
                setInquiryOpen(false);
                showToast(
                  res.ok
                    ? res.data?.message || "Inquiry sent successfully."
                    : res.error || "Unable to send inquiry.",
                );
              }}
            >
              Send inquiry <ArrowRight size={15} />
            </button>
          </div>
        </Modal>
      )}

      {profileOpen && session && (
        <Modal title="Profile" onClose={() => setProfileOpen(false)}>
          <div className="profile-panel">
            <div
              className="profile-avatar"
              style={
                profileDraft.avatar
                  ? {
                      backgroundImage: `url(${profileDraft.avatar})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                  : undefined
              }
            >
              {!profileDraft.avatar && <CircleUserRound size={30} />}
            </div>
            <div>
              <h3>{profileDraft.name || session.name}</h3>
              <p className="muted">{session.email}</p>
            </div>
          </div>
          <div className="form-grid">
            <label>
              Display name
              <input
                className="form-input"
                value={profileDraft.name ?? ""}
                onChange={(e) =>
                  setProfileDraft((c) => ({ ...c, name: e.target.value }))
                }
              />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Bio
              <textarea
                className="form-input form-textarea"
                value={profileDraft.bio ?? ""}
                onChange={(e) =>
                  setProfileDraft((c) => ({ ...c, bio: e.target.value }))
                }
                placeholder="Share a brief note for buyers or sellers."
              />
            </label>
          </div>
          <div className="modal-foot">
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setProfileOpen(false)}
            >
              Close
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                writeProfile(session.email, profileDraft);
                setProfile(profileDraft);
                setProfileOpen(false);
                showToast("Profile updated");
              }}
            >
              Save profile
            </button>
          </div>
        </Modal>
      )}

      {settingsOpen && (
        <Modal title="Settings" onClose={() => setSettingsOpen(false)}>
          <div className="settings-list">
            <div className="settings-row">
              <div>
                <strong>Appearance</strong>
              </div>
              <button
                type="button"
                className={`theme-toggle ${theme === "dark" ? "on" : ""}`}
                onClick={() => setTheme((c) => (c === "dark" ? "light" : "dark"))}
                style={{ marginLeft: "auto" }}
              >
                <span className="theme-toggle-icon">
                  {theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}
                </span>
                <span className="theme-toggle-label">
                  {theme === "dark" ? "Dark" : "Light"}
                </span>
              </button>
            </div>
          </div>
          <div className="modal-foot">
            <button
              type="button"
              className="button button-primary"
              onClick={() => setSettingsOpen(false)}
            >
              Done
            </button>
          </div>
        </Modal>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
