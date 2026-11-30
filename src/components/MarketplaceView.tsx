"use client";

import { useState } from "react";
import { ArrowRight, Filter, MapPin, Plus, Search } from "lucide-react";
import { getListingStatus, Property } from "@/lib/marketplace";
import { PANABO_BARANGAYS } from "@/lib/yutara-config";
import { PropertyCard } from "@/components/PropertyCard";
import { PromotedCarousel } from "@/components/PromotedCarousel";
import { DemoUser } from "@/lib/demo-auth";

const QUICK_BARANGAYS = [
  { label: "All Panabo", value: "All barangays" },
  { label: "Brgy. Gredu", value: "Gredu" },
  { label: "Brgy. New Pandan", value: "New Pandan" },
  { label: "Brgy. San Vicente", value: "San Vicente" },
  { label: "Brgy. Cagangohan", value: "Cagangohan" },
  { label: "Poblacion", value: "Poblacion" },
  { label: "A.O. Floirendo", value: "A.O. Floirendo" },
];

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
  areaRange = "All sizes",
  setAreaRange,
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
  areaRange?: string;
  setAreaRange?: (value: string) => void;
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
  const [savedOnly, setSavedOnly] = useState(false);

  const visibleList = savedOnly
    ? filtered.filter((property) => saved.includes(property.id))
    : filtered;

  const hasActiveFilters = Boolean(
    query.trim() ||
      type !== "All types" ||
      barangay !== "All barangays" ||
      minPrice.trim() ||
      maxPrice.trim() ||
      areaRange !== "All sizes" ||
      savedOnly,
  );
  const showSearchResults = hasSearched || hasActiveFilters;

  const promoted = visibleList.filter((property) => property.promoted);
  const nonPromoted = visibleList.filter((property) => !property.promoted);

  const clearAllFilters = () => {
    setQuery("");
    setType("All types");
    setBarangay("All barangays");
    setMinPrice("");
    setMaxPrice("");
    setAreaRange?.("All sizes");
    setSavedOnly(false);
    setHasSearched(false);
    setFiltersOpen(false);
  };

  const renderCards = (
    items: Property[],
    heading: string,
    eyebrow: string,
    showWhenEmpty: boolean = true,
  ) => {
    if (items.length === 0 && !showWhenEmpty) return null;
    return (
      <section className="market-section">
        <div className="market-section-heading">
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h2>{heading}</h2>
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
            <p>Try adjusting your Panabo City search criteria.</p>
            <button className="btn btn-outline btn-sm" onClick={clearAllFilters}>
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
        <div className="market-dir-header">
          <div>
            <div className="eyebrow">Panabo City Land Directory</div>
            <h1>Land Marketplace</h1>
            <p>
              Explore sample residential, commercial, agricultural, and
              industrial land parcels across Panabo City, Davao del Norte.
            </p>
          </div>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={onSell}
          >
            <Plus size={16} /> Add Land for Sale
          </button>
        </div>

        <div className="quick-barangay-row" role="group" aria-label="Quick barangay filter">
          <span className="quick-barangay-label">Quick Barangay Filter:</span>
          {QUICK_BARANGAYS.map((chip) => {
            const active = barangay === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                className={`quick-barangay-chip ${active ? "active" : ""}`}
                onClick={() => setBarangay(chip.value)}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="market-directory-grid">
          <form
            id="marketplace-search-panel"
            className={`market-sidebar-card ${filtersOpen ? "open" : ""}`}
            onSubmit={(event) => {
              event.preventDefault();
              handleSearch();
            }}
          >
            <div className="market-sidebar-head">
              <h3>Filter Properties</h3>
              <button
                type="button"
                className="market-sidebar-reset"
                onClick={clearAllFilters}
              >
                Reset
              </button>
            </div>

            <div className="filter-group">
              <label htmlFor="marketplace-keyword">Keyword</label>
              <div className="market-search-field">
                <Search size={16} aria-hidden="true" />
                <input
                  id="marketplace-keyword"
                  type="search"
                  aria-label="Search land by name, location, or type"
                  placeholder="Title or barangay..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            </div>

            <div className="filter-group">
              <label htmlFor="marketplace-barangay">Barangay</label>
              <select
                id="marketplace-barangay"
                value={barangay}
                onChange={(event) => setBarangay(event.target.value)}
                className="input"
              >
                <option value="All barangays">All Panabo Barangays</option>
                {PANABO_BARANGAYS.map((item) => (
                  <option key={item} value={item}>
                    Brgy. {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="marketplace-property-type">Property Type</label>
              <select
                id="marketplace-property-type"
                value={type}
                onChange={(event) => setType(event.target.value)}
                className="input"
              >
                <option value="All types">All Property Types</option>
                <option value="Residential">Residential</option>
                <option value="Agricultural">Agricultural</option>
                <option value="Commercial">Commercial</option>
                <option value="Industrial">Industrial</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Price Range (₱)</label>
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

            {setAreaRange && (
              <div className="filter-group">
                <label htmlFor="marketplace-lot-area">Lot Area (sqm)</label>
                <select
                  id="marketplace-lot-area"
                  value={areaRange}
                  onChange={(event) => setAreaRange(event.target.value)}
                  className="input"
                >
                  <option value="All sizes">Any Lot Area</option>
                  <option value="under-300">Under 300 sqm</option>
                  <option value="300-1000">300 – 1,000 sqm</option>
                  <option value="over-1000">Over 1,000 sqm</option>
                </select>
              </div>
            )}

            <label className="market-saved-toggle">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(event) => setSavedOnly(event.target.checked)}
              />
              <span>Saved Properties Only ({saved.length})</span>
            </label>

            <button className="btn btn-primary" type="submit">
              Apply Filters
            </button>
          </form>

          <section className="market-results">
            <div className="market-search-trigger-row">
              <div className="market-toolbar-summary">
                <span className="market-count-pill">
                  Showing {visibleList.length}{" "}
                  {visibleList.length === 1 ? "matching property" : "matching properties"} in Panabo City
                </span>
                {session && (
                  <span className="market-saved-count">
                    {saved.length} {saved.length === 1 ? "saved land" : "saved lands"}
                  </span>
                )}
              </div>
              <div className="market-toolbar-controls">
                <label className="market-sort-wrap">
                  <span className="sr-only">Sort properties</span>
                  <select
                    className="input market-sort-select"
                    aria-label="Sort properties"
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                  >
                    <option value="Recommended">Sort: Featured First</option>
                    <option value="Price: Low to High">Price: Low to High</option>
                    <option value="Price: High to Low">Price: High to Low</option>
                    <option value="Lot Area: Largest First">Lot Area: Largest First</option>
                    <option value="Newest">Newest Listed</option>
                  </select>
                </label>
                <button
                  className="btn btn-primary market-mobile-filter-btn"
                  type="button"
                  onClick={() => setFiltersOpen((open) => !open)}
                  aria-expanded={filtersOpen}
                  aria-controls="marketplace-search-panel"
                >
                  <Filter size={16} /> Search Land
                </button>
              </div>
            </div>

            {!showSearchResults && (
              <>
                <section className="market-promoted-section">
                  <div className="market-section-heading">
                    <div>
                      <div className="eyebrow">YuTara Promoted</div>
                      <h2>Featured Promoted Lands</h2>
                    </div>
                    <p>
                      Seller-promoted Panabo City parcels currently open for offers.
                    </p>
                  </div>
                  <PromotedCarousel
                    properties={promoted.filter(
                      (property) =>
                        getListingStatus(property) === "OPEN_FOR_OFFERS",
                    )}
                    saved={saved}
                    onSave={toggleSave}
                    onOpen={onOpen}
                  />
                </section>

                <div className="market-sections">
                  {renderCards(nonPromoted, "All land for sale", "All Listings")}
                </div>
              </>
            )}

            {showSearchResults && (
              <div className="market-sections">
                {savedOnly
                  ? renderCards(visibleList, "Saved matching properties", "Search Results")
                  : renderCards(filtered, "Matching properties", "Search Results")}
              </div>
            )}

            {!showSearchResults && visibleList.length === 0 && (
              <div className="empty-state">
                <MapPin size={32} />
                <h3>No properties available.</h3>
                <p>There are no active listings at the moment.</p>
              </div>
            )}

            <div className="market-sell-callout">
              <button className="btn btn-outline" onClick={onSell}>
                Have land to list? Sell with YuTara <ArrowRight size={15} />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
