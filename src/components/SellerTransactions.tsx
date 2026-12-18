"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText } from "lucide-react";
import { apiGetProgress, type ApiProgressRecord } from "@/lib/api-client";
import { TransactionProgress } from "./TransactionDetails";
import { formatMoney } from "@/lib/marketplace";

export function SellerTransactions({ email }: { email: string }) {
  const [records, setRecords] = useState<ApiProgressRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void apiGetProgress().then((res) => {
      if (res.ok && res.data) {
        setRecords(
          res.data.records.filter(
            (r) => r.sellerEmail.toLowerCase() === email.toLowerCase(),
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
        <h3>No seller progress records yet</h3>
        <p className="muted">
          When buyers inquire about your published listings, reported progress appears here.
        </p>
        <Link className="button button-ghost" href="/?view=seller">
          Manage listings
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
              <p className="muted">Buyer: {rec.buyerName} · Record {rec.id}</p>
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
