"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import {
  apiGetSiteVisits,
  apiUpdateSiteVisit,
  type ApiSiteVisit,
} from "@/lib/api-client";

export default function SiteVisitsPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [visits, setVisits] = useState<ApiSiteVisit[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadVisits = useCallback(async () => {
    const current = await syncServerSession();
    setSession(current);
    if (current) {
      const res = await apiGetSiteVisits();
      if (res.ok && res.data) {
        setVisits(res.data.siteVisits);
      }
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadVisits();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadVisits]);

  async function updateStatus(
    id: string,
    status: "CONFIRMED" | "DECLINED" | "CANCELLED",
  ) {
    const res = await apiUpdateSiteVisit(id, { status });
    if (res.ok) {
      await loadVisits();
    }
  }

  if (!loaded) {
    return (
      <div className="app-shell">
        <main className="workspace">
          <div className="container">
            <div className="empty-state">
              <span className="spinner" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="app-shell">
        <main className="workspace">
          <div className="container">
            <div className="eyebrow">Property Site Visits</div>
            <h1 className="display">Site Visits</h1>
            <div className="empty-state">
              <Calendar size={40} />
              <h3>Sign in to view your site-visit requests.</h3>
              <p>
                Site-visit requests are non-binding appointments and require no
                booking fee.
              </p>
              <Link href="/login?next=/bookings" className="btn btn-primary">
                Log In
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <AppLayout session={session} pageTitle="Site Visits" showSearch={false}>
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Non-Binding Appointments</div>
              <h1>Property Site Visits</h1>
              <p className="muted">
                Track site-visit requests you have sent or received. Site visits
                communicate interest only — no booking fee or sale contract is
                created.
              </p>
            </div>
          </div>

          {visits.length === 0 ? (
            <div className="empty-state">
              <Calendar size={40} />
              <h3>No site-visit requests yet.</h3>
              <p>
                Open any published Panabo listing and choose Request site visit.
              </p>
              <Link href="/marketplace" className="btn btn-primary">
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Parties</th>
                    <th>Preferred Date / Note</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visits.map((visit) => {
                    const isSeller =
                      visit.sellerEmail.toLowerCase() ===
                      session.email.toLowerCase();
                    return (
                      <tr key={visit.id}>
                        <td>
                          <Link
                            href={`/marketplace/${visit.propertyId}`}
                            className="button-link"
                          >
                            <strong>{visit.propertyTitle}</strong>
                          </Link>
                        </td>
                        <td>
                          <div>Buyer: {visit.buyerName}</div>
                          <div className="muted" style={{ fontSize: "0.8rem" }}>
                            Seller: {visit.sellerName}
                          </div>
                        </td>
                        <td>
                          {visit.preferredDate && (
                            <div>
                              <strong>{visit.preferredDate}</strong>
                            </div>
                          )}
                          <div className="muted" style={{ fontSize: "0.82rem" }}>
                            {visit.message}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              visit.status === "CONFIRMED"
                                ? "badge-green"
                                : visit.status === "DECLINED" ||
                                    visit.status === "CANCELLED"
                                  ? "badge-red"
                                  : "badge-amber"
                            }`}
                          >
                            {visit.status}
                          </span>
                        </td>
                        <td>
                          {visit.status === "PENDING" && (
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              {isSeller && (
                                <>
                                  <button
                                    type="button"
                                    className="button button-primary"
                                    onClick={() => void updateStatus(visit.id, "CONFIRMED")}
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    className="button button-ghost"
                                    onClick={() => void updateStatus(visit.id, "DECLINED")}
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                className="button button-ghost"
                                onClick={() => void updateStatus(visit.id, "CANCELLED")}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </AppLayout>
    </div>
  );
}
