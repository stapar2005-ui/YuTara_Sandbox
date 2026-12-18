"use client";

import { FileText } from "lucide-react";
import {
  REQUIRED_DOCUMENT_SPECS,
  summarizeDocumentChecklist,
  type DocumentReviewStatus,
  type ListingDocumentRecord,
  type RequiredDocKey,
} from "@/lib/listing-workflow";
import { StatusBadge } from "@/components/StatusBadge";

export function ReviewChecklist({
  documents,
  interactive = false,
  busyKey = null,
  notes = {},
  onNoteChange,
  onReviewDecision,
}: {
  documents: ListingDocumentRecord[];
  interactive?: boolean;
  busyKey?: string | null;
  notes?: Record<string, string>;
  onNoteChange?: (key: RequiredDocKey, value: string) => void;
  onReviewDecision?: (
    key: RequiredDocKey,
    status: DocumentReviewStatus,
    note: string,
  ) => void;
}) {
  const summary = summarizeDocumentChecklist(documents);
  const byKey = new Map(documents.map((d) => [d.key, d]));

  return (
    <div className="yt-checklist">
      <div
        className={`yt-checklist-summary ${summary.isCompleteForApproval ? "complete" : "incomplete"}`}
        role="status"
      >
        <strong>Checklist completeness:</strong> {summary.summaryText}
        {!summary.isCompleteForApproval && summary.missingCount > 0 && (
          <span className="yt-checklist-missing-detail">
            {" "}
            — Missing: {summary.missingLabels.join(", ")}
          </span>
        )}
      </div>

      <div className="yt-checklist-rows">
        {REQUIRED_DOCUMENT_SPECS.map((spec) => {
          const doc = byKey.get(spec.key);
          const status: DocumentReviewStatus = doc?.status ?? "NOT_SUBMITTED";
          const hasFile = Boolean(doc?.fileName);
          const currentNote = notes[spec.key] ?? doc?.reviewerNote ?? "";

          return (
            <div className="yt-checklist-row" key={spec.key}>
              <div className="yt-checklist-row-head">
                <div>
                  <div className="yt-checklist-row-title">
                    <FileText size={15} aria-hidden="true" />
                    <strong>{spec.label}</strong>
                  </div>
                  <p className="yt-checklist-row-meta">
                    {hasFile ? (
                      <>
                        Sample placeholder: <code>{doc?.fileName}</code> (v{doc?.version ?? 1}
                        {doc?.isDemoPlaceholder ? " · Demo sample only" : ""})
                      </>
                    ) : (
                      <span>No record uploaded yet.</span>
                    )}
                  </p>
                  {doc?.reviewerNote && !interactive && (
                    <p className="yt-checklist-note">Note: {doc.reviewerNote}</p>
                  )}
                </div>
                <StatusBadge status={status} />
              </div>

              {interactive && onReviewDecision && (
                <div className="yt-checklist-controls">
                  <input
                    type="text"
                    className="form-input yt-checklist-note-input"
                    aria-label={`Review note for ${spec.shortLabel}`}
                    placeholder={`Concise review note for ${spec.shortLabel} (required for correction/reject)`}
                    value={currentNote}
                    onChange={(e) => onNoteChange?.(spec.key, e.target.value)}
                  />
                  <div className="yt-checklist-btn-row">
                    <button
                      type="button"
                      className="rw-btn rw-btn-approve"
                      disabled={!hasFile || busyKey === spec.key}
                      onClick={() => onReviewDecision(spec.key, "REVIEWED", currentNote)}
                    >
                      Mark Reviewed
                    </button>
                    <button
                      type="button"
                      className="rw-btn rw-btn-warn"
                      disabled={busyKey === spec.key}
                      onClick={() =>
                        onReviewDecision(spec.key, "NEEDS_CORRECTION", currentNote)
                      }
                    >
                      Needs Correction
                    </button>
                    <button
                      type="button"
                      className="rw-btn rw-btn-danger"
                      disabled={busyKey === spec.key}
                      onClick={() => onReviewDecision(spec.key, "REJECTED", currentNote)}
                    >
                      Reject Record
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
