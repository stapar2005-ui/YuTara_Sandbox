"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { AppLayout } from "@/components/AppLayout";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { apiGetInquiries, type ApiInquiry } from "@/lib/api-client";

export default function InquiriesPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [inquiries, setInquiries] = useState<ApiInquiry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      const current = await syncServerSession();
      setSession(current);
      if (current) {
        const res = await apiGetInquiries();
        if (res.ok && res.data) {
          setInquiries(res.data.inquiries);
        }
      }
      setLoaded(true);
    };
    void load();
  }, []);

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
            <div className="eyebrow">Inquiries</div>
            <h1 className="display">My Inquiries</h1>
            <div className="empty-state">
              <MessageCircle size={40} />
              <h3>Sign in to view your inquiries.</h3>
              <p>Inquiries are private to the buyer and listing seller.</p>
              <Link href="/login?next=/inquiries" className="btn btn-primary">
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
      <AppLayout session={session} pageTitle="Inquiries" showSearch={false}>
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">Direct Messages</div>
              <h1>Inquiries</h1>
              <p className="muted">
                Inquiries communicate non-binding interest directly between
                buyer and seller. No payment is processed.
              </p>
            </div>
          </div>

          {inquiries.length === 0 ? (
            <div className="empty-state">
              <MessageCircle size={40} />
              <h3>No inquiries yet.</h3>
              <p>
                Open any published Panabo listing to contact the seller directly.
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
                    <th>Counterparty</th>
                    <th>Message &amp; Reply</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiries.map((inquiry) => (
                    <tr key={inquiry.id}>
                      <td>
                        <Link
                          href={`/marketplace/${inquiry.propertyId}`}
                          className="button-link"
                        >
                          <strong>{inquiry.propertyTitle}</strong>
                        </Link>
                      </td>
                      <td>
                        {inquiry.buyerEmail.toLowerCase() ===
                        session.email.toLowerCase()
                          ? `Seller: ${inquiry.sellerName}`
                          : `Buyer: ${inquiry.buyerName}`}
                      </td>
                      <td>
                        <div>{inquiry.message}</div>
                        {inquiry.reply && (
                          <div className="muted" style={{ fontSize: "0.82rem", marginTop: 4 }}>
                            <strong>Reply:</strong> {inquiry.reply}
                          </div>
                        )}
                      </td>
                      <td>
                        {new Date(inquiry.createdAt).toLocaleDateString("en-PH")}
                      </td>
                      <td>
                        <span className="badge badge-green">{inquiry.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </AppLayout>
    </div>
  );
}
