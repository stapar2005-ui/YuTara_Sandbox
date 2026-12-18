"use client";

import Link from "next/link";
import { ArrowRight, Check, Clock, Undo2 } from "lucide-react";
import type { ApiProgressRecord } from "@/lib/api-client";
import {
  getProgressStageLabel,
  PROGRESS_COMPLETION_DISCLAIMER,
  PROGRESS_STAGE_ORDER,
} from "@/lib/listing-workflow";

export function TransactionProgress({
  record,
  productionReviewerEnabled = false,
}: {
  record: ApiProgressRecord;
  productionReviewerEnabled?: boolean;
}) {
  const current = PROGRESS_STAGE_ORDER.indexOf(record.stage);
  const cancelled = record.stage === "CANCELLED";

  return (
    <div>
      <div className="tx-progress">
        {PROGRESS_STAGE_ORDER.map((stage, index) => {
          const done = !cancelled && index < current;
          const active = !cancelled && index === current;
          return (
            <div
              key={stage}
              className={`tx-step ${done ? "done" : ""} ${active ? "active" : ""}`}
            >
              <span className="tx-step-dot">
                {done ? <Check size={12} /> : active ? <Clock size={12} /> : null}
              </span>
              <span className="tx-step-label">
                {getProgressStageLabel(stage, productionReviewerEnabled)}
              </span>
            </div>
          );
        })}
        {cancelled && (
          <div className="tx-step cancelled">
            <span className="tx-step-dot">
              <Undo2 size={12} />
            </span>
            <span className="tx-step-label">Cancelled</span>
          </div>
        )}
      </div>
      <p className="muted" style={{ fontSize: "0.75rem", marginTop: 8 }}>
        {PROGRESS_COMPLETION_DISCLAIMER}
      </p>
      <Link href="/transactions" className="button-link" style={{ fontSize: "0.82rem" }}>
        Manage progress record <ArrowRight size={13} style={{ verticalAlign: "-2px" }} />
      </Link>
    </div>
  );
}
