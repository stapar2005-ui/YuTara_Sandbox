"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { apiGetProgress, type ApiProgressRecord } from "@/lib/api-client";
import { TransactionProgress } from "./TransactionDetails";
import { formatMoney } from "@/lib/marketplace";

export function BuyerTransactions({ email }: { email: string }) {
  const [records, setRecords] = useState<ApiProgressRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void apiGetProgress().then((res) => {
      if (res.ok && res.data) {
        setRecords(
          res.data.records.filter(
            (r) => r.buyerEmail.toLowerCase() === email.toLowerCase(),
          ),
        );
      }
      setLoaded(true);
    });
  }, [email]);

  if (!loaded) return null;
  if (!records.length) {
    return (
      <div className="table-wrap empty-dashboard">
        <FileText size={24} />
        <h3>No buyer progress records yet</h3>
        <p className="muted">
          Send an inquiry on a published listing to start tracking reported progress.
        </p>
        <Link className="button button-ghost" href="/marketplace">
          Browse marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="tx-list">
      {records.map((rec) => (
        <article className="tx-card" key={rec.id}>
          <div className="tx-card-head">
            <div className="tx-card-main">
              <h3>{rec.propertyTitle}</h3>
              <p className="muted">
                Barangay {rec.barangay}, {rec.city} · Seller: {rec.sellerName}
              </p>
            </div>
            <div className="tx-card-amount">
              <span className="muted">Seller asking</span>
              <strong>{formatMoney(rec.askingPrice)}</strong>
            </div>
          </div>
          <TransactionProgress record={rec} />
        </article>
      ))}
    </div>
  );
}
