"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
} from "lucide-react";
import { money, Property } from "@/lib/marketplace";

export function PromotedCarousel({
  properties,
  saved,
  onSave,
  onOpen,
}: {
  properties: Property[];
  saved: number[];
  onSave: (id: number) => void;
  onOpen: (property: Property) => void;
}) {
  const [active, setActive] = useState(0);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [imageFailedFor, setImageFailedFor] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || properties.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setActive((current) => (current + 1) % properties.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused, properties.length]);

  if (!properties.length) {
    return (
      <div className="featured-empty">
        Featured sample listings appear here only after publication review approval.
      </div>
    );
  }

  const property = properties[active % properties.length];

  const move = (direction: number) =>
    setActive(
      (current) =>
        (current + direction + properties.length) % properties.length,
    );

  const endDrag = (clientX: number) => {
    if (dragStart === null) return;
    const delta = clientX - dragStart;
    if (Math.abs(delta) > 45) move(delta < 0 ? 1 : -1);
    setDragStart(null);
  };

  const description =
    property.description.length > 105
      ? `${property.description.slice(0, 105).trim()}...`
      : property.description;

  const imageFailed = imageFailedFor === property.id;
  const imageAlt = `${property.title} in Barangay ${property.barangay}, Panabo City (illustrative demo photo)`;
  const imageStyle = { objectPosition: property.imagePosition || "center" };

  const renderImage = (className: string) =>
    imageFailed ? (
      <div className={`${className} featured-image-fallback`}>
        <strong>YuTara</strong>
        <span>Sample image unavailable</span>
      </div>
    ) : (
      <Image
        className={className}
        src={property.image}
        alt={imageAlt}
        fill
        sizes="(max-width: 767px) 100vw, (max-width: 1199px) 90vw, 1180px"
        style={imageStyle}
        onError={() => setImageFailedFor(property.id)}
        priority
      />
    );

  const badges = (
    <div className="featured-badges">
      <span className="badge badge-promoted">Featured Sample (Demo)</span>
    </div>
  );

  const saveButton = (
    <button
      type="button"
      className="icon-button featured-save"
      aria-label={
        saved.includes(property.id) ? "Remove saved property" : "Save property"
      }
      onClick={() => onSave(property.id)}
    >
      <Heart
        size={17}
        fill={saved.includes(property.id) ? "#8B4A20" : "none"}
      />
    </button>
  );

  const viewButton = (
    <button type="button" className="button button-primary" onClick={() => onOpen(property)}>
      View property <ArrowRight size={15} />
    </button>
  );

  const dots = (
    <div className="featured-dots">
      {properties.map((item, index) => (
        <button
          type="button"
          key={item.id}
          aria-label={`Show featured sample property ${index + 1}`}
          aria-current={index === active ? "true" : undefined}
          className={index === active ? "active" : ""}
          onClick={() => setActive(index)}
        />
      ))}
    </div>
  );

  return (
    <div
      className="featured-carousel"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}
      onPointerDown={(event) => {
        setPaused(true);
        setDragStart(event.clientX);
      }}
      onPointerUp={(event) => {
        endDrag(event.clientX);
        setPaused(false);
      }}
      onPointerCancel={() => {
        setDragStart(null);
        setPaused(false);
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div key={property.id} className="featured-card featured-desktop-card">
        {renderImage("featured-image")}
        <div className="featured-overlay" />
        <button
          type="button"
          className="featured-save featured-save-desktop"
          aria-label={
            saved.includes(property.id) ? "Remove saved property" : "Save property"
          }
          onClick={() => onSave(property.id)}
        >
          <Heart
            size={17}
            fill={saved.includes(property.id) ? "#8B4A20" : "none"}
            color={saved.includes(property.id) ? "#8B4A20" : "currentColor"}
          />
        </button>
        <div className="featured-content">
          {badges}
          <div className="property-type">
            {property.type || property.propertyType} lot · Demo document review
          </div>
          <h3 className="featured-title">{property.title}</h3>
          <p className="featured-location">
            <MapPin size={15} /> Barangay {property.barangay}, {property.city},{" "}
            {property.province}
          </p>
          <div className="featured-price">{money(property.price)}</div>
          <div className="featured-meta">
            {property.area.toLocaleString()} sqm <span>•</span>{" "}
            {property.type || property.propertyType}
          </div>
          <div className="featured-actions">{viewButton}</div>
        </div>
      </div>

      <article key={`${property.id}-mobile`} className="featured-mobile-card">
        <div className="featured-mobile-image">
          {renderImage("featured-image")}
        </div>
        <div className="featured-mobile-content">
          {badges}
          <h3>{property.title}</h3>
          <p className="featured-mobile-description">{description}</p>
          <p className="featured-location">
            <MapPin size={15} /> Barangay {property.barangay}, {property.city}
          </p>
          <div className="featured-mobile-price">{money(property.price)}</div>
          <div className="featured-meta">
            {property.area.toLocaleString()} sqm <span>•</span>{" "}
            {property.type || property.propertyType}
          </div>
          <div className="featured-mobile-actions">
            {viewButton}
            {saveButton}
          </div>
        </div>
        <div className="featured-mobile-controls">
          <button
            type="button"
            className="featured-arrow"
            aria-label="Previous featured property"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={21} />
          </button>
          {dots}
          <button
            type="button"
            className="featured-arrow"
            aria-label="Next featured property"
            onClick={() => move(1)}
          >
            <ChevronRight size={21} />
          </button>
        </div>
      </article>

      <button
        type="button"
        className="featured-arrow featured-arrow-left"
        aria-label="Previous featured property"
        onClick={() => move(-1)}
      >
        <ChevronLeft size={21} />
      </button>
      <button
        type="button"
        className="featured-arrow featured-arrow-right"
        aria-label="Next featured property"
        onClick={() => move(1)}
      >
        <ChevronRight size={21} />
      </button>
      <div className="featured-dots">
        {properties.map((item, index) => (
          <button
            type="button"
            key={item.id}
            aria-label={`Show featured property ${index + 1}`}
            className={index === active ? "active" : ""}
            onClick={() => setActive(index)}
          />
        ))}
      </div>
    </div>
  );
}
