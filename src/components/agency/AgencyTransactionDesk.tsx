"use client";

import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/marketplace";
import { apiGetProgress, type ApiProgressRecord } from "@/lib/api-client";
import { getProgressStageLabel } from "@/lib/listing-workflow";

export function AgencyTransactionDesk() {
  const [records, setRecords] = useState<ApiProgressRecord[]>([]);

  useEffect(() => {
    void apiGetProgress().then((res) => {
      if (res.ok && res.data) {
        setRecords(res.data.records);
      }
    });
  }, []);

  const active = records.filter(
    (rec) => rec.stage !== "RECORDED_COMPLETE" && rec.stage !== "CANCELLED",
  );

  if (!active.length) {
    return (
      <p className="muted">
        No active progress records in the Demo review queue.
      </p>
    );
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Record</th>
            <th>Buyer / Seller</th>
            <th>Property</th>
            <th>Reported Stage</th>
            <th>Seller Asking</th>
          </tr>
        </thead>
        <tbody>
          {active.map((rec) => (
            <tr key={rec.id}>
              <td>
                <code className="tx-ref">{rec.id}</code>
              </td>
              <td>
                <strong>{rec.buyerName}</strong>
                <br />
                <span className="muted">{rec.sellerName}</span>
              </td>
              <td>
                <strong>{rec.propertyTitle}</strong>
                <br />
                <span className="muted">
                  Barangay {rec.barangay}, {rec.city}
                </span>
              </td>
              <td>
                <span className="badge badge-status">
                  {getProgressStageLabel(rec.stage, false)}
                </span>
              </td>
              <td>{formatMoney(rec.askingPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
