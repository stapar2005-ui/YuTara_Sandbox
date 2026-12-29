"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Filter, MapPin, Search } from "lucide-react";
import { isActiveListing, Property } from "@/lib/marketplace";
import { PANABO_BARANGAYS } from "@/lib/yutara-config";
import { PropertyCard } from "@/components/PropertyCard";
import { PromotedCarousel } from "@/components/PromotedCarousel";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { DemoUser } from "@/lib/demo-auth";

export function MarketplaceView({
  query,
  setQuery,
  type,
  setType,
  barangay,
  setBarangay,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  sort,
  setSort,
  filtered,
  saved,
  toggleSave,
  onOpen,
  onSell,
  session,
}: {
  query: string;
  setQuery: (value: string) => void;
  type: string;
  setType: (value: string) => void;
  barangay: string;
  setBarangay: (value: string) => void;
  minPrice: string;
  setMinPrice: (value: string) => void;
  maxPrice: string;
  setMaxPrice: (value: string) => void;
  sort: string;
  setSort: (value: string) => void;
  filtered: Property[];
  saved: number[];
  toggleSave: (id: number) => void;
  onOpen: (property: Property) => void;
  onSell: () => void;
  session: DemoUser | null;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [minArea, setMinArea] = useState("");
  const [maxArea, setMaxArea] = useState("");

  const areaFiltered = useMemo(() => {
    return filtered.filter((property) => {
      if (minArea && property.area < Number(minArea)) return false;
      if (maxArea && property.area > Number(maxArea)) return false;
      return true;
    });
  }, [filtered, minArea, maxArea]);

  const showSearchResults =
    hasSearched ||
    Boolean(query.trim()) ||
    type !== "All types" ||
    barangay !== "All barangays" ||
    Boolean(minPrice) ||
    Boolean(maxPrice) ||
    Boolean(minArea) ||
    Boolean(maxArea);

  const promoted = areaFiltered.filter((property) => property.promoted);
  const nonPromoted = areaFiltered.filter((property) => !property.promoted);

  const clearAllFilters = () => {
    setQuery("");
    setType("All types");
    setBarangay("All barangays");
    setMinPrice("");
    setMaxPrice("");
    setMinArea("");
    setMaxArea("");
    setHasSearched(false);
    setFiltersOpen(false);
  };

  const renderCards = (
    items: Property[],
    heading: string,
    eyebrow: string,
    showWhenEmpty = true,
  ) => {
    if (items.length === 0 && !showWhenEmpty) return null;
    return (
      <section className="market-section">
        <div className="market-section-heading">
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h2>
              {heading} ({items.length})
            </h2>
          </div>
        </div>
        {items.length ? (
          <div className="property-grid">
            {items.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                saved={saved.includes(property.id)}
                onSave={() => toggleSave(property.id)}
                onOpen={() => onOpen(property)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <MapPin size={32} />
            <h3>No properties match your filters.</h3>
            <p>Try adjusting your barangay, category, price, or lot area range.</p>
            <button type="button" className="btn btn-ghost" onClick={clearAllFilters}>
              Clear all filters
            </button>
          </div>
        )}
      </section>
    );
  };

  const handleSearch = () => {
    setHasSearched(true);
    setFiltersOpen(false);
  };

  return (
    <div className="marketplace-page page">
      <div className="container">
        <div className="market-top-bar">
          <div className="quick-pills-row" style={{ marginBottom: 0 }}>
            {["All types", "Residential", "Agricultural", "Commercial"].map((option) => (
              <button
                key={option}
                type="button"
                className={`quick-pill ${type === option ? "active" : ""}`}
                onClick={() => {
                  setType(option);
                  if (
                    option === "All types" &&
                    !query.trim() &&
                    barangay === "All barangays" &&
                    !minPrice &&
                    !maxPrice &&
                    !minArea &&
                    !maxArea
                  ) {
                    setHasSearched(false);
                  }
                }}
              >
                {option === "All types" ? "All Lots" : option}
              </button>
            ))}
          </div>

          <div className="market-search-trigger-row" style={{ marginBottom: 0 }}>
            <select
              aria-label="Sort properties"
              className="input market-sort-select"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option>Recommended</option>
              <option>Price: Low to High</option>
              <option>Price: High to Low</option>
              <option>Area: Largest First</option>
              <option>Newest</option>
            </select>
            <Link href="/marketplace/map" className="btn btn-ghost">
              <Compass size={16} /> Map View
            </Link>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls="marketplace-search-panel"
            >
              <Filter size={16} /> Filter Land
            </button>
            {session && (
              <Link href="/saved-lands" className="market-saved-count">
                {saved.length} {saved.length === 1 ? "saved land" : "saved lands"}
              </Link>
            )}
          </div>
        </div>

        <form
          id="marketplace-search-panel"
          className={`market-search-panel market-search-toolbar ${filtersOpen ? "open" : ""}`}
          onSubmit={(event) => {
            event.preventDefault();
            handleSearch();
          }}
        >
          <label className="market-search-field">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search land by name, location, or type"
              placeholder="Search Panabo land by title, barangay, or category"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <button className="btn btn-primary" type="submit">
            Search
          </button>
          <div className="filter-group">
            <label htmlFor="marketplace-property-type">Category</label>
            <select
              id="marketplace-property-type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="input"
            >
              <option>All types</option>
              <option>Residential</option>
              <option>Agricultural</option>
              <option>Commercial</option>
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="marketplace-barangay">
              Panabo Barangay ({PANABO_BARANGAYS.length})
            </label>
            <select
              id="marketplace-barangay"
              value={barangay}
              onChange={(event) => setBarangay(event.target.value)}
              className="input"
            >
              <option>All barangays</option>
              {PANABO_BARANGAYS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label>Asking price (PHP)</label>
            <div className="range-row">
              <input
                placeholder="Min ₱"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
                inputMode="numeric"
                className="input"
                aria-label="Minimum price"
              />
              <input
                placeholder="Max ₱"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                inputMode="numeric"
                className="input"
                aria-label="Maximum price"
              />
            </div>
          </div>
          <div className="filter-group">
            <label>Lot area (sqm)</label>
            <div className="range-row">
              <input
                placeholder="Min sqm"
                value={minArea}
                onChange={(event) => setMinArea(event.target.value)}
                inputMode="numeric"
                className="input"
                aria-label="Minimum lot area"
              />
              <input
                placeholder="Max sqm"
                value={maxArea}
                onChange={(event) => setMaxArea(event.target.value)}
                inputMode="numeric"
                className="input"
                aria-label="Maximum lot area"
              />
            </div>
          </div>
          <button className="btn btn-ghost" type="button" onClick={clearAllFilters}>
            Clear
          </button>
        </form>

        <div className="market-layout">
          <section className="market-results">
            {!showSearchResults && (
              <>
                <section className="market-promoted-section">
                  <div className="market-section-heading">
                    <div>
                      <div className="eyebrow">Panabo City Highlights (Demo)</div>
                      <h2>Published Panabo Highlights</h2>
                    </div>
                    <p className="muted">
                      Showing only published synthetic demo listings ({areaFiltered.length} total).
                    </p>
                  </div>
                  <PromotedCarousel
                    properties={promoted.filter((property) =>
                      isActiveListing(property),
                    )}
                    saved={saved}
                    onSave={toggleSave}
                    onOpen={onOpen}
                  />
                </section>

                <div className="market-sections">
                  {renderCards(
                    nonPromoted,
                    "Published sample listings",
                    "All Published Listings",
                  )}
                </div>
              </>
            )}

            {showSearchResults && (
              <div className="market-sections">
                {renderCards(areaFiltered, "Matching properties", "Search Results")}
              </div>
            )}

            <div style={{ marginTop: 24 }}>
              <DocumentDisclaimer compact />
            </div>

            <div className="market-sell-callout">
              <div>
                <div className="eyebrow" style={{ marginBottom: "0.35rem" }}>
                  100% Free Listing Site
                </div>
                <h3 style={{ margin: "0 0 0.25rem", fontSize: "1.15rem" }}>
                  Listing land in Panabo City?
                </h3>
                <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--muted-color)" }}>
                  YuTara is completely free to list — zero fees and zero
                  commissions. New listings stay private until required
                  documents pass review.
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={onSell}>
                Submit Land <ArrowRight size={15} />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
