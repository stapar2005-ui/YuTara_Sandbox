"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Flag, Globe, ShieldAlert, X } from "lucide-react";
import type { MarketplaceProperty } from "@/lib/marketplace";
import {
  evaluatePublicationEligibility,
  OWNERSHIP_CAPACITY_LABELS,
  type DocumentReviewStatus,
  type ListingAuditEntry,
  type RequiredDocKey,
  type WorkflowListingCore,
} from "@/lib/listing-workflow";
import { formatMoney } from "@/lib/marketplace";
import { SITE_IDENTITY } from "@/lib/site-config";
import { StatusBadge } from "@/components/StatusBadge";
import { ReviewChecklist } from "@/components/ReviewChecklist";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";

export function ReviewDialog({
  listing,
  auditLogs,
  canApprove,
  productionReviewerEnabled,
  busy,
  error,
  onClose,
  onDocumentDecision,
  onFlagDiscrepancy,
  onResolveDiscrepancies,
  onRequestCorrection,
  onApproveForPublication,
  onPublish,
  onSuspendOrReject,
}: {
  listing: MarketplaceProperty;
  auditLogs: ListingAuditEntry[];
  canApprove: boolean;
  productionReviewerEnabled: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onDocumentDecision: (
    key: RequiredDocKey,
    status: DocumentReviewStatus,
    note: string,
  ) => Promise<void>;
  onFlagDiscrepancy: (discrepancy: string) => Promise<void>;
  onResolveDiscrepancies: () => Promise<void>;
  onRequestCorrection: (reason: string) => Promise<void>;
  onApproveForPublication: (reason: string) => Promise<void>;
  onPublish: (reason: string) => Promise<void>;
  onSuspendOrReject: (
    action: "suspend" | "reject" | "archive",
    reason: string,
  ) => Promise<void>;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [discrepancyInput, setDiscrepancyInput] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [destructiveAction, setDestructiveAction] = useState<
    "suspend" | "reject" | "archive" | null
  >(null);
  const [destructiveConfirmed, setDestructiveConfirmed] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const docs = listing.documents ?? [];
  const eligibility = evaluatePublicationEligibility({
    id: listing.id,
    version: listing.version ?? 1,
    title: listing.title,
    propertyType: listing.propertyType,
    barangay: listing.barangay,
    area: listing.area,
    price: listing.price,
    roadAccess: listing.roadAccess,
    utilities: listing.utilities,
    description: listing.description,
    latitude: listing.latitude,
    longitude: listing.longitude,
    sellerEmail: listing.sellerEmail || "",
    ownershipCapacity: listing.ownershipCapacity ?? "REGISTERED_OWNER",
    authorityReference: listing.authorityReference,
    ownershipDeclared: listing.ownershipDeclared ?? true,
    workflowStatus: listing.workflowStatus ?? "PENDING_REVIEW",
    documents: docs,
    discrepancyFlags: listing.discrepancyFlags ?? [],
  } satisfies WorkflowListingCore);

  const workflowStatus = listing.workflowStatus ?? "PENDING_REVIEW";

  return (
    <div
      className="rw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rw-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rw-modal-sheet">
        <div className="rw-modal-head">
          <div>
            <div className="rw-modal-eyebrow">
              {productionReviewerEnabled
                ? "Authorized Partner Document Review"
                : "Simulated Document Inspection (Demo Mode)"}
            </div>
            <h2 id="rw-dialog-title">{listing.title}</h2>
            <p className="rw-modal-sub">
              Listing #{listing.id} · v{listing.version ?? 1} · Barangay {listing.barangay}, Panabo City ·{" "}
              {listing.area.toLocaleString()} sqm · {formatMoney(listing.price)}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StatusBadge status={workflowStatus} />
            <button
              type="button"
              className="rw-icon-close"
              aria-label="Close inspection dialog"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="rw-modal-body">
          {!productionReviewerEnabled && (
            <div className="rw-demo-strip">
              <ShieldAlert size={15} aria-hidden="true" />
              <span>
                <strong>{SITE_IDENTITY.proposedCollaborationLabel}.</strong> Decisions recorded here are labeled{" "}
                <em>Demo document review</em> and affect only isolated sandbox records.
              </span>
            </div>
          )}

          {error && (
            <div className="rw-error-banner" role="alert">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="rw-info-grid">
            <div className="rw-info-card">
              <span className="rw-info-label">Seller / Representative</span>
              <strong>{listing.seller}</strong>
              <small>
                {listing.ownershipCapacity
                  ? OWNERSHIP_CAPACITY_LABELS[listing.ownershipCapacity]
                  : "Registered property owner"}
              </small>
              {listing.authorityReference && (
                <small>Authority ref: {listing.authorityReference}</small>
              )}
            </div>
            <div className="rw-info-card">
              <span className="rw-info-label">Seller-Reported Facts</span>
              <strong>
                {listing.propertyType} · {listing.area.toLocaleString()} sqm
              </strong>
              <small>Asking: {formatMoney(listing.price)} · Utilities: {listing.utilities || "Not specified"}</small>
            </div>
          </div>

          <section className="rw-section">
            <h3>Required 4-Record Document Checklist</h3>
            <p className="rw-section-hint">
              Inspect each record individually. If even one required record is missing,
              unreviewed, or flagged, publication approval stays blocked server-side.
            </p>
            <ReviewChecklist
              documents={docs}
              interactive
              busyKey={busy ? "all" : null}
              notes={notes}
              onNoteChange={(key, value) =>
                setNotes((prev) => ({ ...prev, [key]: value }))
              }
              onReviewDecision={(key, status, note) => {
                void onDocumentDecision(key, status, note);
              }}
            />
          </section>

          <section className="rw-section">
            <h3>Discrepancies &amp; Escalation</h3>
            {listing.discrepancyFlags && listing.discrepancyFlags.length > 0 ? (
              <div className="rw-discrepancy-list">
                {listing.discrepancyFlags.map((flag) => (
                  <div key={flag} className="rw-discrepancy-item">
                    <Flag size={14} aria-hidden="true" />
                    <span>{flag}</span>
                  </div>
                ))}
                <button
                  type="button"
                  className="rw-btn rw-btn-secondary"
                  disabled={busy}
                  onClick={() => void onResolveDiscrepancies()}
                >
                  Mark Discrepancies Resolved
                </button>
              </div>
            ) : (
              <p className="rw-section-hint">No open discrepancies flagged.</p>
            )}
            <div className="rw-inline-form">
              <input
                type="text"
                className="form-input"
                placeholder="Flag mismatch, missing tax clearance, or ownership question..."
                value={discrepancyInput}
                onChange={(e) => setDiscrepancyInput(e.target.value)}
              />
              <button
                type="button"
                className="rw-btn rw-btn-warn"
                disabled={busy || discrepancyInput.trim().length < 4}
                onClick={async () => {
                  await onFlagDiscrepancy(discrepancyInput.trim());
                  setDiscrepancyInput("");
                }}
              >
                Flag Discrepancy
              </button>
            </div>
          </section>

          <section className="rw-section rw-gate-panel">
            <h3>Publication Gate Decision</h3>
            {!eligibility.eligible && (
              <ul className="rw-gate-blockers">
                {eligibility.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}

            <label className="form-label" style={{ marginTop: 10 }}>
              Reviewer decision note / seller correction message
              <textarea
                className="form-input form-textarea"
                rows={2}
                placeholder="Enter concise reason (required for Request Correction, Suspend, Reject, or Archive)"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
              />
            </label>

            <div className="rw-action-bar">
              <button
                type="button"
                className="rw-btn rw-btn-warn"
                disabled={busy || actionReason.trim().length < 4}
                onClick={() => void onRequestCorrection(actionReason.trim())}
              >
                Request Correction
              </button>

              {canApprove && workflowStatus !== "APPROVED_FOR_PUBLICATION" && workflowStatus !== "PUBLISHED" && (
                <button
                  type="button"
                  className="rw-btn rw-btn-primary"
                  disabled={busy || !eligibility.eligible}
                  onClick={() => void onApproveForPublication(actionReason.trim())}
                >
                  <CheckCircle2 size={15} /> Approve for Publication
                </button>
              )}

              {canApprove && workflowStatus === "APPROVED_FOR_PUBLICATION" && (
                <button
                  type="button"
                  className="rw-btn rw-btn-approve"
                  disabled={busy || !eligibility.eligible}
                  onClick={() => void onPublish(actionReason.trim())}
                >
                  <Globe size={15} /> Publish Listing
                </button>
              )}

              <button
                type="button"
                className="rw-btn rw-btn-danger"
                disabled={busy}
                onClick={() => {
                  setDestructiveAction("suspend");
                  setDestructiveConfirmed(false);
                }}
              >
                Suspend / Unpublish
              </button>
              <button
                type="button"
                className="rw-btn rw-btn-danger-outline"
                disabled={busy}
                onClick={() => {
                  setDestructiveAction("reject");
                  setDestructiveConfirmed(false);
                }}
              >
                Reject Listing
              </button>
            </div>

            {destructiveAction && (
              <div className="rw-confirm-box" role="alert">
                <strong>
                  Confirm {destructiveAction.toUpperCase()} — removes listing immediately from all public views
                </strong>
                <label className="check-label" style={{ marginTop: 8 }}>
                  <input
                    type="checkbox"
                    checked={destructiveConfirmed}
                    onChange={(e) => setDestructiveConfirmed(e.target.checked)}
                  />
                  <span>
                    I confirm this destructive moderation action and have entered a clear audit reason above (min 5 characters).
                  </span>
                </label>
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button
                    type="button"
                    className="rw-btn rw-btn-secondary"
                    onClick={() => setDestructiveAction(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="rw-btn rw-btn-danger"
                    disabled={
                      busy || !destructiveConfirmed || actionReason.trim().length < 5
                    }
                    onClick={async () => {
                      await onSuspendOrReject(destructiveAction, actionReason.trim());
                      setDestructiveAction(null);
                      setActionReason("");
                    }}
                  >
                    Confirm {destructiveAction}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="rw-section">
            <h3>Server Audit Trail ({auditLogs.length})</h3>
            {auditLogs.length === 0 ? (
              <p className="rw-section-hint">No audit entries recorded yet.</p>
            ) : (
              <ul className="rw-audit-list">
                {auditLogs.slice(0, 12).map((entry) => (
                  <li key={entry.id} className="rw-audit-item">
                    <div className="rw-audit-top">
                      <strong>{entry.action.replaceAll("_", " ")}</strong>
                      <span>
                        v{entry.listingVersion} · {new Date(entry.timestamp).toLocaleString("en-PH")}
                      </span>
                    </div>
                    <div className="rw-audit-meta">
                      {entry.actorName} ({entry.actorRole})
                      {entry.previousStatus && entry.nextStatus
                        ? ` · ${entry.previousStatus} → ${entry.nextStatus}`
                        : ""}
                      {entry.isDemoDecision ? " · Demo decision" : ""}
                    </div>
                    {entry.reason && <p className="rw-audit-reason">{entry.reason}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <DocumentDisclaimer compact showOfficialHelp={false} />
        </div>
      </div>
    </div>
  );
}
