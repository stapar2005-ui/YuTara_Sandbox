"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Compass, MapPin } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { BuyerTransactions } from "@/components/BuyerTransactions";
import { SellerTransactions } from "@/components/SellerTransactions";
import { DocumentVault } from "@/components/DocumentVault";
import { StatusBadge } from "@/components/StatusBadge";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { formatMoney, getWorkflowStatus, Property } from "@/lib/marketplace";
import { readMyListings } from "@/lib/property-store";
import {
  apiGetInquiries,
  apiGetSiteVisits,
  type ApiInquiry,
  type ApiSiteVisit,
} from "@/lib/api-client";

export default function DashboardPage() {
  const router = useRouter();
  const [session, setSession] = useState<DemoUser | null>(null);
  const [myListings, setMyListings] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<ApiInquiry[]>([]);
  const [visits, setVisits] = useState<ApiSiteVisit[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadData = useCallback(async () => {
    const user = await syncServerSession();
    if (!user) {
      router.replace("/login?next=/dashboard");
      return;
    }
    setSession(user);
    const [mine, inqRes, visitRes] = await Promise.all([
      readMyListings(),
      apiGetInquiries(),
      apiGetSiteVisits(),
    ]);
    setMyListings(mine);
    setInquiries(inqRes.ok && inqRes.data ? inqRes.data.inquiries : []);
    setVisits(visitRes.ok && visitRes.data ? visitRes.data.siteVisits : []);
    setLoaded(true);
  }, [router]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  if (!loaded || !session) {
    return (
      <div className="app-shell">
        <AppLayout session={session} pageTitle="My Properties" showSearch={false}>
          <div className="container">
            <div className="empty-state">
              <span className="spinner" />
            </div>
          </div>
        </AppLayout>
      </div>
    );
  }

  const publishedListings = myListings.filter(
    (l) => getWorkflowStatus(l) === "PUBLISHED",
  );
  const draftOrReviewListings = myListings.filter(
    (l) => getWorkflowStatus(l) !== "PUBLISHED",
  );

  return (
    <div className="app-shell">
      <AppLayout session={session} pageTitle="My Properties" showSearch={false}>
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">My YuTara Workspace</div>
              <h1>Welcome, {session.name}</h1>
              <p className="muted">
                Track your submitted Panabo listings, document checklist status,
                direct inquiries, site visits, and reported progress.
              </p>
            </div>
            <Link href="/?view=seller" className="btn btn-primary">
              Submit / Manage Listings
            </Link>
          </div>

          <div className="stats">
            <div className="stat">
              <span>Published listings</span>
              <strong>{publishedListings.length}</strong>
            </div>
            <div className="stat">
              <span>Private / in review</span>
              <strong>{draftOrReviewListings.length}</strong>
            </div>
            <div className="stat">
              <span>Inquiries</span>
              <strong>{inquiries.length}</strong>
            </div>
            <div className="stat">
              <span>Site-visit requests</span>
              <strong>{visits.length}</strong>
            </div>
          </div>

          <div className="section-heading" style={{ marginTop: 36 }}>
            <div>
              <div className="eyebrow">My Listings · 100% Free</div>
              <h2>My submitted listings</h2>
            </div>
            <Link href="/marketplace/map" className="btn btn-ghost">
              <Compass size={15} /> Explore Live Map
            </Link>
          </div>

          {myListings.length === 0 ? (
            <div className="table-wrap empty-dashboard">
              <p className="muted">
                You have not submitted any land listings yet. Listing on YuTara
                is 100% free — zero fees and zero commissions.
              </p>
              <Link href="/?view=seller" className="btn btn-primary">
                Submit a Free Listing
              </Link>
            </div>
          ) : (
            <div className="dashboard-grid">
              {myListings.map((listing) => {
                const wf = getWorkflowStatus(listing);
                const isPublished = wf === "PUBLISHED";
                return (
                  <article className="asset-card" key={listing.id}>
                    <div
                      className="asset-image"
                      style={{
                        backgroundImage: `url(${listing.image})`,
                        backgroundPosition: listing.imagePosition || "center",
                      }}
                    />
                    <div className="property-body">
                      <StatusBadge status={wf} />
                      <h3 style={{ marginTop: 8 }}>{listing.title}</h3>
                      <p className="property-location">
                        <MapPin size={14} /> Barangay {listing.barangay}, {listing.city}
                      </p>
                      <div className="property-meta">
                        <strong className="price">{formatMoney(listing.price)}</strong>
                        <span className="area">{listing.area.toLocaleString()} sqm</span>
                      </div>

                      <DocumentVault property={listing} />

                      <div className="promo-box" style={{ marginTop: 12 }}>
                        {isPublished ? (
                          <Link
                            href={`/marketplace/${listing.id}`}
                            className="btn btn-ghost btn-sm"
                          >
                            View Public Listing <ArrowRight size={14} />
                          </Link>
                        ) : (
                          <small className="muted">
                            Your listing stays private until all 4 checklist
                            records pass review and publication — 100% free.
                          </small>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="section-heading" style={{ marginTop: 40 }}>
            <div>
              <div className="eyebrow">Buyer Progress</div>
              <h2>Properties you inquired about</h2>
            </div>
            <Link href="/transactions" className="btn btn-ghost">
              Open Progress Tracker
            </Link>
          </div>
          <BuyerTransactions email={session.email} />

          <div className="section-heading" style={{ marginTop: 40 }}>
            <div>
              <div className="eyebrow">Seller Progress</div>
              <h2>Buyer progress on your listings</h2>
            </div>
          </div>
          <SellerTransactions email={session.email} />

          <div style={{ marginTop: 32 }}>
            <DocumentDisclaimer />
          </div>
        </div>
      </AppLayout>
    </div>
  );
}
