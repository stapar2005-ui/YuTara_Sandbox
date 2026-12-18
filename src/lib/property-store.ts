import { activeProperties, type Property } from "./marketplace";

export const PROPERTIES_EVENT = "yutara-properties-change";

export function emitPropertiesChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PROPERTIES_EVENT));
}

/**
 * Fetches publicly eligible PUBLISHED listings from the authoritative server API.
 * Private drafts, unreviewed submissions, and suspended listings are excluded server-side.
 */
export async function readProperties(): Promise<Property[]> {
  if (typeof window === "undefined") {
    return activeProperties;
  }
  try {
    const res = await fetch("/api/listings?scope=public", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return activeProperties;
    const data = (await res.json()) as { listings?: Property[] };
    return Array.isArray(data.listings) ? data.listings : activeProperties;
  } catch {
    return activeProperties;
  }
}

/**
 * Fetches listings owned by the authenticated seller (including private drafts
 * and submissions awaiting review or correction).
 */
export async function readMyListings(): Promise<Property[]> {
  if (typeof window === "undefined") return [];
  try {
    const res = await fetch("/api/listings?scope=mine", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { listings?: Property[] };
    return Array.isArray(data.listings) ? data.listings : [];
  } catch {
    return [];
  }
}

export async function readListingById(id: number | string): Promise<{
  listing: Property | null;
  status: number;
  accessScope?: string;
}> {
  if (typeof window === "undefined") {
    const found = activeProperties.find((p) => p.id === Number(id)) ?? null;
    return { listing: found, status: found ? 200 : 404 };
  }
  try {
    const res = await fetch(`/api/listings/${id}`, {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) return { listing: null, status: res.status };
    const data = (await res.json()) as { listing?: Property; accessScope?: string };
    return {
      listing: data.listing ?? null,
      status: res.status,
      accessScope: data.accessScope,
    };
  } catch {
    return { listing: null, status: 0 };
  }
}
