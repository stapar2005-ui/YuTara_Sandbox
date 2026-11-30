"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Building2,
  CircleUserRound,
  Compass,
  FileCheck2,
  FileText,
  Heart,
  Home as HomeIcon,
  Layers,
  MapPin,
  Maximize2,
  Menu,
  Moon,
  Search,
  Sun,
  Users,
  X,
} from "lucide-react";
import {
  clearStoredSession,
  DemoUser,
  getStoredSession,
  SESSION_EVENT,
} from "@/lib/demo-auth";
import { readProperties } from "@/lib/property-store";
import { notificationsFor } from "@/lib/notifications";
import { readProfile, UserProfile, writeProfile } from "@/lib/profile";
import type { Inquiry } from "@/lib/inquiries";
import {
  applyTheme,
  getStoredTheme,
  setStoredTheme,
  Theme,
} from "@/lib/theme";
import { YuTaraLogo } from "@/components/YuTaraLogo";
import { AppLayout } from "@/components/AppLayout";
import { Modal } from "@/components/Modal";
import { MarketplaceView } from "@/components/MarketplaceView";
import { PropertyDetailView } from "@/components/PropertyDetailView";
import { SellLandView, SellerTab } from "@/components/SellLandView";
import { AdminView } from "@/components/AdminView";
import {
  getInitialProperties,
  isActiveListing,
  Property,
} from "@/lib/marketplace";

type View = "home" | "marketplace" | "property" | "seller" | "admin";

export default function Home() {
  const router = useRouter();
  const [view, setView] = useState<View>("home");
  const [properties, setProperties] = useState<Property[]>(getInitialProperties);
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
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryMessage, setInquiryMessage] = useState(
    "Hello, I am interested in this property and would like to know more about its availability.",
  );
  const [toast, setToast] = useState("");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sellerTab, setSellerTab] = useState<SellerTab>("listings");
  const [sellForm, setSellForm] = useState({
    title: "",
    type: "Residential",
    barangay: "Gredu",
    price: "",
    area: "",
    description: "",
    image: "",
  });
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All types");
  const [sort, setSort] = useState("Recommended");
  const [barangay, setBarangay] = useState("All barangays");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [areaRange, setAreaRange] = useState("All sizes");
  const [spotIndex, setSpotIndex] = useState(0);

  const [scrolled, setScrolled] = useState(false);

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

  useEffect(() => {
    const syncSession = async () => {
      const next = getStoredSession();
      setSession(next);

      // Handle view redirect after session is confirmed (fixes race condition
      // where ?view=admin was checked before session was available)
      const requested = new URLSearchParams(window.location.search).get("view") as View | null;
      if (requested === "admin" && next?.role !== "ADMIN") return;
      if (requested === "marketplace" && next?.role === "ADMIN") {
        setView("admin");
        router.replace("/?view=admin#land-listings");
        return;
      }
      if (requested === "seller" && !next) return;
      if (requested === "home" || requested === "marketplace") {
        setView(requested);
        return;
      }
      if (requested && next && ["property", "seller", "admin"].includes(requested)) {
        setView(requested);
      }
    };
    const syncInquiries = async () => {
      const { readInquiries } = await import("@/lib/inquiries");
      const data = await readInquiries();
      setInquiries(data);
    };
    const loadSaved = () => {
      try {
        const raw = window.localStorage.getItem("yutara-saved");
        const parsed = raw ? JSON.parse(raw) : [];
        setSaved(Array.isArray(parsed) ? parsed : []);
      } catch {
        setSaved([]);
      }
    };
    const timer = window.setTimeout(() => {
      syncSession();
      syncInquiries();
      loadSaved();
    }, 0);
    window.addEventListener("storage", syncSession);
    window.addEventListener(SESSION_EVENT, syncSession);
    window.addEventListener("storage", syncInquiries);
    window.addEventListener(SESSION_EVENT, syncInquiries);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", syncSession);
      window.removeEventListener(SESSION_EVENT, syncSession);
      window.removeEventListener("storage", syncInquiries);
      window.removeEventListener(SESSION_EVENT, syncInquiries);
    };
  }, [router]);

  useEffect(() => {
    setStoredTheme(theme);
  }, [theme]);

  useEffect(() => {
    const sync = async () => {
      const data = await readProperties();
      setProperties(data);
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    const sync = async () => {
      const email = getStoredSession()?.email ?? null;
      const props = await readProperties();
      setNotifications(await notificationsFor(email, props));
      if (email) {
        const prof = await readProfile(email);
        setProfile(prof);
      } else {
        setProfile({});
      }
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("storage", sync);
    window.addEventListener(SESSION_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener(SESSION_EVENT, sync);
    };
  }, []);

  const toggleSave = (id: number) => {
    const next = saved.includes(id)
      ? saved.filter((item) => item !== id)
      : [...saved, id];
    setSaved(next);
    try {
      window.localStorage.setItem("yutara-saved", JSON.stringify(next));
    } catch {}
    setToast(
      saved.includes(id)
        ? "Removed from saved properties"
        : "Saved to your properties",
    );
    window.setTimeout(() => setToast(""), 2400);
  };

  const persistProperties = async (
    updater: (current: Property[]) => Property[],
  ) => {
    const next = updater(properties);
    const { writeProperties } = await import("@/lib/property-store");
    const saved = await writeProperties(next);
    setProperties(next);
    return saved;
  };

  const handleCreateListing = async () => {
    if (!session?.email) return;
    const newProperty: Property = {
      id: Date.now(),
      title: sellForm.title,
      propertyType: sellForm.type,
      type: sellForm.type,
      barangay: sellForm.barangay,
      city: "Panabo City",
      province: "Davao del Norte",
      region: "Davao Region",
      country: "Philippines",
      generalAddress: `${sellForm.barangay}, Panabo City, Davao del Norte`,
      price: Number(sellForm.price),
      area: Number(sellForm.area),
      description: sellForm.description,
      image: sellForm.image || "/images/panabo-lot-1.jpg",
      seller: session.name || "Seller",
      sellerEmail: session.email,
      listingStatus: "OPEN_FOR_OFFERS",
      roadAccess: "BARANGAY_ROAD",
      latitude: 7.3056,
      longitude: 125.6842,
      promoted: false,
    };

    await persistProperties((current) => [newProperty, ...current]);
    setToast("Property listing published successfully!");
    window.setTimeout(() => setToast(""), 3000);
    setSellerTab("listings");
    setSellForm({
      title: "",
      type: "Residential",
      barangay: "Gredu",
      price: "",
      area: "",
      description: "",
      image: "",
    });
  };

  const handleReplyInquiry = async (inquiryId: string, replyMessage: string) => {
    const { replyToInquiry } = await import("@/lib/inquiries");
    await replyToInquiry(inquiryId, replyMessage);
    setToast("Reply sent to buyer.");
    window.setTimeout(() => setToast(""), 3000);
  };

  const publicProperties = useMemo(
    () =>
      properties.filter(
        (property) => isActiveListing(property),
      ),
    [properties],
  );

  const filtered = useMemo(() => {
    const next = publicProperties.filter((property) => {
      const haystack = `${property.title} ${property.barangay} ${property.type || property.propertyType} ${property.description}`.toLowerCase();
      const matchesArea =
        areaRange === "All sizes" ||
        (areaRange === "under-300" && property.area < 300) ||
        (areaRange === "300-1000" && property.area >= 300 && property.area <= 1000) ||
        (areaRange === "over-1000" && property.area > 1000);
      return (
        haystack.includes(query.toLowerCase()) &&
        (type === "All types" || (property.type || property.propertyType) === type) &&
        (barangay === "All barangays" || property.barangay === barangay) &&
        (!minPrice || property.price >= Number(minPrice)) &&
        (!maxPrice || property.price <= Number(maxPrice)) &&
        matchesArea
      );
    });
    return [...next].sort((a, b) =>
      sort === "Price: Low to High"
        ? a.price - b.price
        : sort === "Price: High to Low"
          ? b.price - a.price
          : sort === "Lot Area: Largest First"
            ? b.area - a.area
            : sort === "Newest"
              ? b.id - a.id
              : Number(Boolean(b.promoted)) - Number(Boolean(a.promoted)),
    );
  }, [query, type, barangay, minPrice, maxPrice, areaRange, sort, publicProperties]);

  const go = (next: View) => {
    if (next === "admin" && session?.role !== "ADMIN") return router.push("/login");
    if (next === "marketplace" && session?.role === "ADMIN") {
      setView("admin");
      router.replace("/?view=admin#land-listings");
      return;
    }
    if (next === "seller" && !session) return router.push("/login");
    setView(next);
    setSelected(null);
    setAccountMenuOpen(false);
    setMobileNavOpen(false);
    if (next === "marketplace") {
      router.replace("/?view=marketplace");
    } else if (next === "home") {
      router.replace("/");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openSeller = (target: SellerTab) => {
    if (!session) {
      router.push("/login");
      return;
    }
    setSellerTab(target);
    setView("seller");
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
      areaRange={areaRange}
      setAreaRange={setAreaRange}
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

  const spotlightListings = useMemo(
    () => publicProperties.slice(0, 2),
    [publicProperties],
  );
  const activeSpot = spotlightListings[spotIndex % Math.max(1, spotlightListings.length)];

  const openBarangayInMarketplace = (targetBarangay: string) => {
    setBarangay(targetBarangay);
    setQuery("");
    go("marketplace");
  };

  return (
    <div className="app-shell">
      {(view === "home" || !session) && view !== "admin" && (
        <nav className={`public-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="public-nav-inner">
          <div className="public-nav-left">
            <button
              className="public-brand"
              onClick={() => { setView("home"); router.replace("/"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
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
                go("home");
              }}
            >
              Home
            </Link>
            {session?.role !== "ADMIN" && (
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
            )}
            <Link
              href="/services"
              className="public-nav-link"
              onClick={() => { setMobileNavOpen(false); }}
            >
              Services
            </Link>
            <Link
              href="/about"
              className="public-nav-link"
              onClick={() => { setMobileNavOpen(false); }}
            >
              About Us
            </Link>
            <Link
              href="/contact"
              className="public-nav-link"
              onClick={() => { setMobileNavOpen(false); }}
            >
              Contact Us
            </Link>
          </div>
          <div className="public-nav-right">
            {!session && (
              <span className="header-auth-links">
                <Link href="/login" className="header-link home-login-button">Log In</Link>
                <Link href="/register" className="header-link home-register-button">Register</Link>
              </span>
            )}
            {session && (
              <>
                <Link
                  className="header-link ghost workspace-header-link"
                  href={session.role === "ADMIN" ? "/?view=admin#land-listings" : session.role.startsWith("AGENCY") ? "/agency" : "/marketplace"}
                >
                  {session.role === "ADMIN" ? "Land Listings" : session.role.startsWith("AGENCY") ? "Agency Portal" : "My YuTara"}
                </Link>
                <button
                  className="icon-button notif-trigger"
                  aria-label={`Notifications (${notifications.total})`}
                  onClick={() => router.push("/notifications")}
                >
                  <Bell size={19} />
                  {notifications.total > 0 && <span className="notif-badge">{notifications.total}</span>}
                </button>
                <button
                  className="menu-button account-trigger"
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                >
                  <CircleUserRound size={19} />
                </button>
                <button className="button button-danger" onClick={() => {
                  clearStoredSession();
                  setStoredTheme("light");
                  setTheme("light");
                  setSession(null);
                  setAccountMenuOpen(false);
                  setSelected(null);
                  setSellerTab("listings");
                  setView("home");
                  router.replace("/");
                }}>
                  Log out
                </button>
                {accountMenuOpen && (
                  <div className="account-menu" role="menu">
                    {session.role === "USER" && <button onClick={() => { setAccountMenuOpen(false); router.push("/marketplace"); }}>Marketplace</button>}
                    {session.role === "USER" && <button onClick={() => { setAccountMenuOpen(false); router.push("/dashboard"); }}>My Properties</button>}
                    {session.role.startsWith("AGENCY") && <button onClick={() => { setAccountMenuOpen(false); router.push("/agency"); }}>Agency Portal</button>}
                    <button onClick={() => { setAccountMenuOpen(false); setProfileDraft({ name: profile.name ?? session.name, bio: profile.bio ?? "", avatar: profile.avatar ?? "" }); setProfileOpen(true); }}>Profile</button>
                    <button onClick={() => { setAccountMenuOpen(false); setSettingsOpen(true); }}>Settings</button>
                    {session.role === "ADMIN" && <button onClick={() => go("admin")}>Land Listings</button>}
                    <hr />
                    <button onClick={() => { clearStoredSession(); setStoredTheme("light"); setTheme("light"); setSession(null); setAccountMenuOpen(false); setSelected(null); setSellerTab("listings"); setView("home"); router.replace("/"); }}>Log out</button>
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
        {mobileNavOpen && (
          <div className="mobile-nav" role="menu">
            <button onClick={() => { setMobileNavOpen(false); go("home"); }}>Home</button>
            {session?.role !== "ADMIN" && <button onClick={() => { setMobileNavOpen(false); go("marketplace"); }}>Marketplace</button>}
            {session?.role === "USER" && <Link href="/dashboard" onClick={() => setMobileNavOpen(false)}>My Properties</Link>}
            {session?.role === "ADMIN" && <Link href="/?view=admin#land-listings" onClick={() => setMobileNavOpen(false)}>Land Listings</Link>}
            {session?.role === "ADMIN" && <Link href="/?view=admin#user-registrations" onClick={() => setMobileNavOpen(false)}>User Registrations</Link>}
            <Link href="/about" onClick={() => setMobileNavOpen(false)}>About Us</Link>
            <Link href="/services" onClick={() => setMobileNavOpen(false)}>Services Offered</Link>
            <Link href="/contact" onClick={() => setMobileNavOpen(false)}>Contact Us</Link>
            {!session && (
              <>
                <Link href="/login" onClick={() => setMobileNavOpen(false)}>Log In</Link>
                <Link href="/register" onClick={() => setMobileNavOpen(false)}>Register</Link>
              </>
            )}
            {session && <button onClick={() => { setMobileNavOpen(false); clearStoredSession(); setStoredTheme("light"); setTheme("light"); setSession(null); setView("home"); router.replace("/"); }}>Log out</button>}
          </div>
        )}
      </nav>
      )}

      {view === "home" && (
        <>
          <section className="hero-section fade-up hero-transparent">
            <div
              className="hero-bg"
              style={{ backgroundImage: `url("/images/property-hero.png")` }}
            />
            <div className="hero-overlay" />
            <div className="hero-topo" aria-hidden="true" />
            <div className="hero-content hero-content-left">
              <div className="hero-split">
                <div className="hero-copy-col">
                  <div className="hero-eyebrow">
                    <MapPin size={13} aria-hidden="true" />
                    PANABO CITY&apos;S DIGITAL LAND MARKETPLACE
                  </div>
                  <h1 className="hero-heading">
                    <span className="hero-heading-line">Find the Right Land.</span>
                    <span className="hero-heading-accent">Discover New Possibilities.</span>
                  </h1>
                  <p className="hero-subhead">
                    Explore land properties, compare important details, and
                    discover opportunities through one centralized platform.
                  </p>
                  <div className="hero-actions">
                    <button
                      className="btn btn-primary hero-btn-cream"
                      onClick={() => go("marketplace")}
                    >
                      Explore Properties <ArrowRight size={16} />
                    </button>
                    <button
                      className="btn btn-outline hero-btn-outline-light"
                      onClick={() => openSeller("new")}
                    >
                      Sell Your Land
                    </button>
                  </div>
                  <button
                    type="button"
                    className="hero-learn-link"
                    onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
                  >
                    Why choose YuTara? <ArrowRight size={14} />
                  </button>
                  <div className="hero-trust">
                    <span className="hero-trust-stat">
                      <MapPin size={14} /> Panabo City, Davao del Norte
                    </span>
                    <span className="hero-trust-divider" aria-hidden="true" />
                    <span className="hero-trust-stat">
                      <Compass size={14} /> 40 Barangays Covered
                    </span>
                    <span className="hero-trust-divider" aria-hidden="true" />
                    <span className="hero-trust-stat">
                      <Building2 size={14} /> DNSC Student PropTech Prototype
                    </span>
                  </div>
                </div>

                {activeSpot && (
                  <div className="hero-spotlight-card">
                    <div className="hero-spot-tabs" role="tablist" aria-label="Sample Panabo land listings">
                      {spotlightListings.map((spot, idx) => (
                        <button
                          key={spot.id}
                          type="button"
                          role="tab"
                          aria-selected={spotIndex === idx}
                          className={`hero-spot-tab ${spotIndex === idx ? "active" : ""}`}
                          onClick={() => setSpotIndex(idx)}
                        >
                          Brgy. {spot.barangay} • {spot.type || spot.propertyType}
                        </button>
                      ))}
                    </div>
                    <div
                      className="hero-spot-media"
                      style={{
                        backgroundImage: `url(${activeSpot.image})`,
                        backgroundPosition: activeSpot.imagePosition || "center",
                      }}
                    >
                      <div className="hero-spot-badges">
                        <span className="badge badge-amber">Sample Listing</span>
                        <span className="badge badge-green">Open for Offers</span>
                      </div>
                      {activeSpot.area > 0 && (
                        <span className="hero-spot-sqm-chip">
                          ₱{Math.round(activeSpot.price / activeSpot.area).toLocaleString()} / sqm
                        </span>
                      )}
                    </div>
                    <div className="hero-spot-body">
                      <div className="prop-icon-pills">
                        <span className="prop-icon-pill">
                          <HomeIcon size={12} /> {activeSpot.type || activeSpot.propertyType}
                        </span>
                        <span className="prop-icon-pill">
                          <Maximize2 size={12} /> {activeSpot.area.toLocaleString()} sqm
                        </span>
                      </div>
                      <h2 className="hero-spot-title">{activeSpot.title}</h2>
                      <p className="hero-spot-loc">
                        <MapPin size={14} /> Brgy. {activeSpot.barangay}, {activeSpot.city}
                      </p>
                      <div className="hero-spot-footer">
                        <div className="hero-spot-price-wrap">
                          <span className="hero-spot-price">
                            ₱{activeSpot.price.toLocaleString()}
                          </span>
                          <span className="hero-spot-price-sub">
                            Sample Panabo Parcel
                          </span>
                        </div>
                        <button
                          type="button"
                          className="hero-spot-cta"
                          onClick={() => router.push(`/marketplace/${activeSpot.id}`)}
                        >
                          View Details <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="search-preview-section fade-up">
            <div className="search-preview-container">
              <div className="search-preview-card">
                <div className="search-preview-form">
                  <div className="search-dock-cell">
                    <span className="search-dock-label">Location</span>
                    <div className="search-field-wrap">
                      <MapPin size={15} aria-hidden="true" />
                      <input
                        className="search-preview-input"
                        placeholder="Location or barangay"
                        aria-label="Location or barangay"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="search-dock-cell">
                    <span className="search-dock-label">Property Type</span>
                    <div className="search-field-wrap">
                      <HomeIcon size={15} aria-hidden="true" />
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
                        <option value="Industrial">Industrial</option>
                      </select>
                    </div>
                  </div>
                  <div className="search-dock-cell">
                    <span className="search-dock-label">Min Budget</span>
                    <div className="search-field-wrap">
                      <span className="search-currency-prefix" aria-hidden="true">₱</span>
                      <input
                        className="search-preview-input"
                        placeholder="Any min"
                        aria-label="Min budget"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        inputMode="numeric"
                      />
                    </div>
                  </div>
                  <div className="search-dock-cell">
                    <span className="search-dock-label">Max Budget</span>
                    <div className="search-field-wrap">
                      <span className="search-currency-prefix" aria-hidden="true">₱</span>
                      <input
                        className="search-preview-input"
                        placeholder="Any max"
                        aria-label="Max budget"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        inputMode="numeric"
                      />
                    </div>
                  </div>
                  <button className="search-preview-btn" onClick={() => go("marketplace")}>
                    <Search size={16} /> Search
                  </button>
                </div>
                <div className="search-preview-image" aria-hidden="true" />
                <div className="search-popular-row">
                  <div className="search-popular-chips">
                    <span className="search-popular-label">Popular Barangays:</span>
                    {["Gredu", "New Pandan", "San Vicente", "Cagangohan"].map((areaName) => (
                      <button
                        key={areaName}
                        type="button"
                        className="search-popular-chip"
                        onClick={() => openBarangayInMarketplace(areaName)}
                      >
                        <MapPin size={12} /> Brgy. {areaName}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="search-popular-chip"
                      onClick={() => openBarangayInMarketplace("All barangays")}
                    >
                      View All
                    </button>
                  </div>
                  <span className="search-live-count">
                    <span className="search-live-dot" aria-hidden="true" />
                    {publicProperties.length} sample Panabo listings
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="intro-band fade-up">
            <div className="container">
              <div className="intro-band-grid">
                <div>
                  <div className="eyebrow">Digital Land Platform</div>
                  <h2>One Centralized Place to Discover Land in Panabo City</h2>
                  <p className="intro-band-lead">
                    YuTara brings scattered land listings into a clean,
                    searchable marketplace where buyers and sellers can compare
                    asking prices, lot areas, and available parcel information
                    side by side — without sifting through unstructured feeds.
                  </p>
                  <span className="intro-tagline">Yuta ba? YuTara!</span>
                </div>
                <div className="intro-facts-grid">
                  <div className="intro-fact-card">
                    <div className="intro-fact-icon"><Layers size={18} /></div>
                    <div>
                      <strong>Centralized Local Listings</strong>
                      <p>Residential, agricultural, and commercial parcels organized by Panabo City barangay.</p>
                    </div>
                  </div>
                  <div className="intro-fact-card">
                    <div className="intro-fact-icon"><FileText size={18} /></div>
                    <div>
                      <strong>Clear Parcel Information</strong>
                      <p>Compare asking price, price per square meter, lot area, road access, and document notes.</p>
                    </div>
                  </div>
                  <div className="intro-fact-card">
                    <div className="intro-fact-icon"><Users size={18} /></div>
                    <div>
                      <strong>Built with Local Professionals in Mind</strong>
                      <p>Student-developed prototype at Davao del Norte State College designed for future collaboration with licensed brokers.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="featured-lands-section home-featured-lands fade-up" id="featured-lands">
            <div className="container">
              <div className="section-heading section-heading-centered">
                <div className="eyebrow">Featured Properties</div>
                <h2>Explore Sample Land Listings</h2>
                <p>
                  Review residential, agricultural, and commercial land
                  opportunities across Panabo City with structured property
                  details.
                </p>
              </div>
              <div className="featured-grid">
                {publicProperties.slice(0, 6).map((property) => {
                  const category = property.type || property.propertyType;
                  const pricePerSqm = property.area > 0 ? Math.round(property.price / property.area) : 0;
                  return (
                    <div key={property.id} className="featured-land-card fade-up">
                      <div
                        className="featured-image"
                        style={{
                          backgroundImage: `url(${property.image})`,
                          backgroundPosition: property.imagePosition || "center",
                        }}
                      >
                        {property.promoted && (
                          <span className="featured-badge">Promoted</span>
                        )}
                        <span className="featured-status-pill">Open for Offers</span>
                        <button
                          className="featured-save"
                          aria-label={saved.includes(property.id) ? "Remove saved property" : "Save property"}
                          onClick={() => toggleSave(property.id)}
                        >
                          <Heart
                            size={16}
                            fill={saved.includes(property.id) ? "#8A4F32" : "none"}
                            color={saved.includes(property.id) ? "#8A4F32" : "currentColor"}
                          />
                        </button>
                      </div>
                      <div className="featured-body">
                        <div className="prop-icon-pills">
                          <span className="prop-icon-pill">
                            <HomeIcon size={12} /> <span className="featured-type">{category}</span>
                          </span>
                          <span className="featured-area">{property.area.toLocaleString()} sqm</span>
                        </div>
                        <h3 className="featured-title">{property.title}</h3>
                        <p className="featured-location">
                          <MapPin size={14} /> Brgy. {property.barangay}, {property.city}
                        </p>
                        <div className="featured-meta">
                          <div>
                            <span className="featured-price">₱{property.price.toLocaleString()}</span>
                            <span className="featured-price-unit">
                              ₱{pricePerSqm.toLocaleString()} / sqm
                            </span>
                          </div>
                        </div>
                        <button
                          className="featured-btn"
                          onClick={() => router.push(`/marketplace/${property.id}`)}
                        >
                          View Details <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ textAlign: "center", marginTop: "2.25rem" }}>
                <button className="btn btn-outline" onClick={() => go("marketplace")}>
                  View All Sample Listings <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </section>

          <section className="process-section fade-up">
            <div className="container">
              <div className="section-heading section-heading-centered">
                <div className="eyebrow">How YuTara Works</div>
                <h2>Three Straightforward Steps</h2>
                <p>
                  Navigate land discovery at your own pace — from comparing
                  listings to exploring next steps with the right people.
                </p>
              </div>
              <div className="process-steps">
                <div className="process-step">
                  <div className="process-step-head">
                    <div className="process-step-number">01</div>
                    <span className="process-step-tag">Step 01</span>
                  </div>
                  <h3 className="process-step-title">Discover</h3>
                  <p className="process-step-text">
                    Browse land listings across Panabo City using filters for
                    barangay, property type, price range, and lot area.
                  </p>
                </div>
                <div className="process-step">
                  <div className="process-connector" />
                  <div className="process-step-head">
                    <div className="process-step-number">02</div>
                    <span className="process-step-tag">Step 02</span>
                  </div>
                  <h3 className="process-step-title">Review</h3>
                  <p className="process-step-text">
                    Examine available property information, pricing per square
                    meter, approximate location details, and listed document
                    notes.
                  </p>
                </div>
                <div className="process-step">
                  <div className="process-connector" />
                  <div className="process-step-head">
                    <div className="process-step-number">03</div>
                    <span className="process-step-tag">Step 03</span>
                  </div>
                  <h3 className="process-step-title">Connect</h3>
                  <p className="process-step-text">
                    Explore possible next steps with the seller or coordinate
                    with a licensed real estate professional for independent
                    verification.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="features-section fade-up" id="features">
            <div className="container">
              <div className="section-heading section-heading-centered">
                <div className="eyebrow">Why YuTara?</div>
                <h2>Built for Clearer Land Discovery</h2>
                <p>
                  Designed for both first-time land buyers and experienced
                  property seekers looking for organized local information.
                </p>
              </div>
              <div className="features-grid">
                <div className="feature-card">
                  <div className="feature-icon"><Layers size={20} /></div>
                  <h3 className="feature-heading">Centralized Property Listings</h3>
                  <p className="feature-text">
                    Find residential, commercial, and agricultural land
                    opportunities in Panabo City inside one structured
                    marketplace.
                  </p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon"><FileCheck2 size={20} /></div>
                  <h3 className="feature-heading">Organized Property Information</h3>
                  <p className="feature-text">
                    Compare asking prices, lot measurements in square meters,
                    barangay location, and available seller-shared details.
                  </p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon"><Search size={20} /></div>
                  <h3 className="feature-heading">Easier Property Discovery</h3>
                  <p className="feature-text">
                    Narrow down options quickly by keyword, barangay, property
                    type, budget, and lot area without clutter.
                  </p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon"><Users size={20} /></div>
                  <h3 className="feature-heading">Collaboration with Real Estate Professionals</h3>
                  <p className="feature-text">
                    Structured to work alongside licensed brokers, legal
                    advisers, and partner agencies for real-world transactions.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="cta-section fade-up">
            <div className="cta-decoration" />
            <div className="cta-content">
              <h2 className="cta-heading">Your next land opportunity starts here.</h2>
              <p className="cta-text">
                Browse Panabo City sample land listings, compare essential lot
                details, and take a clearer first step toward your next property.
              </p>
              <button className="cta-btn" onClick={() => go("marketplace")}>
                Explore YuTara Marketplace <ArrowRight size={16} />
              </button>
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
                  A student-developed digital land marketplace prototype from
                  Davao del Norte State College, focused on clearer property
                  discovery in Panabo City.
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
                  <li>Davao del Norte State College, Panabo City, Davao del Norte, Philippines</li>
                  <li><a href="mailto:YutaraPanabo@gmail.com">YutaraPanabo@gmail.com</a></li>
                  <li><a href="tel:+639510891896">0951 089 1896</a></li>
                </ul>
                <div className="footer-social">
                  <a href="https://yutarasandbox.vercel.app/" target="_blank" rel="noreferrer">
                    Website
                  </a>
                  <Link href="/contact">Send Inquiry</Link>
                </div>
              </div>
            </div>
            <div className="footer-bottom">
              <span className="footer-bottom-text">
                © 2026 YuTara • Davao del Norte State College, Panabo City, Davao del Norte.
              </span>
              <span className="footer-bottom-text">
                Student PropTech prototype — not an official government title verification registry.
              </span>
            </div>
          </footer>
        </>
      )}

      {view === "marketplace" && (
        session ? (
          <AppLayout session={session} pageTitle="Marketplace" showSearch={false} activeSectionOverride="marketplace">
            <div className="workspace-marketplace">{marketplaceContent}</div>
          </AppLayout>
        ) : (
          <main className="public-marketplace-content">{marketplaceContent}</main>
        )
      )}
      {view === "property" && selected && (
        <PropertyDetailView
          property={selected}
          saved={saved.includes(selected.id)}
          owned={Boolean(session?.email && selected.sellerEmail === session.email)}
          onSave={() => toggleSave(selected.id)}
          onBack={() => { setView("marketplace"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
          onContact={() => { setInquiryOpen(true); }}
          onRequestBooking={async () => {
            if (!session) { router.push(`/login?next=/property/${selected.id}`); return; }
            if (selected.sellerEmail === session.email) {
              setToast("You cannot request a booking on your own listing.");
              window.setTimeout(() => setToast(""), 2500);
              return;
            }
            try {
              const { createBookingRequest } = await import("@/lib/booking-service");
              await createBookingRequest({
                propertyId: selected.id,
                propertyTitle: selected.title,
                buyerId: session.email,
                buyerName: session.name,
                buyerEmail: session.email,
                sellerId: selected.sellerEmail || "seller@yutara.com",
                sellerName: selected.seller,
                message: "Hello, I am interested in booking this property. Please review my request.",
              });
              setToast("Booking request sent to the seller.");
              window.setTimeout(() => setToast(""), 3000);
              go("marketplace");
            } catch (err: unknown) {
              setToast((err as Error).message || "Failed to send booking request.");
              window.setTimeout(() => setToast(""), 3000);
            }
          }}
        />
      )}
      {view === "seller" && (
        session ? (
          <AppLayout session={session} pageTitle="Sell Land" showSearch={false}>
            <SellLandView
              properties={properties.filter(
                (property) => property.seller === "You" || (Boolean(session?.email) && property.sellerEmail === session?.email),
              )}
              inquiries={inquiries}
              tab={sellerTab}
              setTab={setSellerTab}
              sellerEmail={session?.email ?? ""}
              form={sellForm}
              setForm={setSellForm}
              onSubmit={handleCreateListing}
              onReply={handleReplyInquiry}
              onBack={() => { setView("marketplace"); }}
            />
          </AppLayout>
        ) : (
          <SellLandView
          properties={properties.filter(
            (property) => property.seller === "You",
          )}
          inquiries={inquiries}
          tab={sellerTab}
          setTab={setSellerTab}
          sellerEmail=""
          form={sellForm}
          setForm={setSellForm}
          onSubmit={handleCreateListing}
          onReply={handleReplyInquiry}
          onBack={() => { setView("marketplace"); }}
          />
        )
      )}
      {view === "admin" && (
        <AppLayout
          session={session}
          isAgency={false}
          pageTitle="Land Listings"
          showSearch={false}
        >
          <AdminView
            properties={properties}
            onSetListingStatus={(id, listingStatus, terminationReason) => {
              persistProperties((items) =>
                items.map((item) =>
                  item.id === id
                    ? {
                        ...item,
                        listingStatus,
                        terminationReason,
                        terminatedBy:
                          listingStatus === "TERMINATED"
                            ? session?.email
                            : undefined,
                        terminatedAt:
                          listingStatus === "TERMINATED"
                            ? new Date().toISOString()
                            : undefined,
                        promoted:
                          listingStatus === "OPEN_FOR_OFFERS"
                            ? item.promoted
                            : false,
                      }
                    : item,
                ),
              );
              setToast(
                listingStatus === "TERMINATED"
                  ? "Property terminated successfully"
                  : `Property marked ${listingStatus.replaceAll("_", " ").toLowerCase()}`,
              );
              window.setTimeout(() => setToast(""), 2500);
            }}
          />
        </AppLayout>
      )}
      {inquiryOpen && selected && (
        <Modal title="Contact seller" onClose={() => setInquiryOpen(false)}>
          <p className="muted">Send a message about <strong>{selected.title}</strong>.</p>
          <div className="form-grid">
            <label>
              Your message
              <textarea className="form-input form-textarea" value={inquiryMessage} onChange={(e) => setInquiryMessage(e.target.value)} />
            </label>
          </div>
          <div className="modal-foot">
            <button className="button button-ghost" onClick={() => setInquiryOpen(false)}>Cancel</button>
            <button className="button button-primary" onClick={async () => {
              const { addInquiry, readInquiries } = await import("@/lib/inquiries");
              if (selected) {
                await addInquiry({
                  propertyId: selected.id,
                  propertyTitle: selected.title,
                  buyerName: session?.name || "YuTara buyer",
                  buyerEmail: session?.email || "buyer@yutara.com",
                  message: inquiryMessage.trim() || "I am interested in this property.",
                });
                const updated = await readInquiries();
                setInquiries(updated);
              }
              setInquiryOpen(false);
              setToast("Inquiry sent successfully");
              window.setTimeout(() => setToast(""), 2500);
            }}>Send inquiry <ArrowRight size={15} /></button>
          </div>
        </Modal>
      )}
      {profileOpen && session && (
        <Modal title="Profile" onClose={() => setProfileOpen(false)}>
          <div className="profile-panel">
            <div className="profile-avatar" style={profileDraft.avatar ? { backgroundImage: `url(${profileDraft.avatar})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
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
              <input className="form-input" value={profileDraft.name ?? ""} onChange={(e) => setProfileDraft((c) => ({ ...c, name: e.target.value }))} />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Bio
              <textarea className="form-input form-textarea" value={profileDraft.bio ?? ""} onChange={(e) => setProfileDraft((c) => ({ ...c, bio: e.target.value }))} placeholder="Tell buyers or sellers a little about yourself." />
            </label>
          </div>
          <div className="modal-foot">
            <button className="button button-ghost" onClick={() => setProfileOpen(false)}>Close</button>
            <button className="button button-primary" onClick={() => {
              writeProfile(session.email, profileDraft);
              setProfile(profileDraft);
              setProfileOpen(false);
              setToast("Profile updated");
              window.setTimeout(() => setToast(""), 2500);
            }}>Save profile</button>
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
                className={`theme-toggle ${theme === "dark" ? "on" : ""}`}
                onClick={() => setTheme((c) => (c === "dark" ? "light" : "dark"))}
                style={{ marginLeft: "auto" }}
              >
                <span className="theme-toggle-icon">{theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}</span>
                <span className="theme-toggle-label">{theme === "dark" ? "Dark" : "Light"}</span>
              </button>
            </div>
          </div>
          <div className="modal-foot">
            <button className="button button-primary" onClick={() => setSettingsOpen(false)}>Done</button>
          </div>
        </Modal>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
