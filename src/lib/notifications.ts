import type { Property } from "./marketplace";
import { apiGetInquiries, apiGetSiteVisits } from "./api-client";

export type NotificationCounts = {
  inquiries: number;
  bookings: number;
  total: number;
};

/**
 * Counts unread seller inquiries and pending site-visit requests via server APIs.
 */
export async function notificationsFor(
  email: string | null | undefined,
  _properties: Property[],
): Promise<NotificationCounts> {
  void _properties;
  if (!email || typeof window === "undefined") {
    return { inquiries: 0, bookings: 0, total: 0 };
  }
  const lower = email.toLowerCase();
  const [inqRes, visitRes] = await Promise.all([
    apiGetInquiries(),
    apiGetSiteVisits(),
  ]);
  const inquiries =
    inqRes.ok && inqRes.data
      ? inqRes.data.inquiries.filter(
          (i) => i.status === "NEW" && i.sellerEmail.toLowerCase() === lower,
        ).length
      : 0;
  const bookings =
    visitRes.ok && visitRes.data
      ? visitRes.data.siteVisits.filter(
          (v) => v.status === "PENDING" && v.sellerEmail.toLowerCase() === lower,
        ).length
      : 0;
  return { inquiries, bookings, total: inquiries + bookings };
}
