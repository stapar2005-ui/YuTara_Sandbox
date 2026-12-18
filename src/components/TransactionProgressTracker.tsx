"use client";

import { Check, Clock, Undo2 } from "lucide-react";
import {
  getProgressStageLabel,
  PROGRESS_COMPLETION_DISCLAIMER,
  PROGRESS_STAGE_ORDER,
  type ProgressStage,
} from "@/lib/listing-workflow";

export function TransactionProgressTracker({
  currentStage,
  productionReviewerEnabled = false,
}: {
  currentStage: ProgressStage;
  productionReviewerEnabled?: boolean;
}) {
  const cancelled = currentStage === "CANCELLED";
  const currentIdx = PROGRESS_STAGE_ORDER.indexOf(currentStage);

  return (
    <div className="transaction-tracker">
      <div className="tracker-header">
        <h2 className="display">Reported Progress</h2>
        <p className="muted">{PROGRESS_COMPLETION_DISCLAIMER}</p>
      </div>
      <div className="tx-progress">
        {PROGRESS_STAGE_ORDER.map((stage, idx) => {
          const done = !cancelled && idx < currentIdx;
          const active = !cancelled && idx === currentIdx;
          return (
            <div key={stage} className={`tx-step ${done ? "done" : active ? "active" : ""}`}>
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
    </div>
  );
}
