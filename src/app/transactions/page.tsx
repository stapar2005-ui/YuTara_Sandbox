"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, FileText, Info, Undo2 } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import {
  apiGetProgress,
  apiUpdateProgress,
  type ApiProgressRecord,
} from "@/lib/api-client";
import {
  getProgressStageLabel,
  PROGRESS_COMPLETION_DISCLAIMER,
  PROGRESS_STAGE_ORDER,
  type ProgressStage,
} from "@/lib/listing-workflow";
import { formatMoney } from "@/lib/marketplace";
import { SITE_IDENTITY } from "@/lib/site-config";

export default function ProgressTrackerPage() {
  const [session, setSession] = useState<DemoUser | null>(null);
  const [records, setRecords] = useState<ApiProgressRecord[]>([]);
  const [productionReviewerEnabled, setProductionReviewerEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: string; text: string; error?: boolean } | null>(
    null,
  );
  const [cancelNotes, setCancelNotes] = useState<Record<string, string>>({});

  const loadProgress = useCallback(async () => {
    const user = await syncServerSession();
    setSession(user);
    if (user) {
      const res = await apiGetProgress();
      if (res.ok && res.data) {
        setRecords(res.data.records);
        setProductionReviewerEnabled(res.data.productionReviewerEnabled);
      }
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadProgress();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadProgress]);

  async function updateStage(
    record: ApiProgressRecord,
    stage: ProgressStage,
    note?: string,
  ) {
    setBusyId(record.id);
    setNotice(null);
    const res = await apiUpdateProgress(record.id, {
      stage,
      note,
      cancellationReason: stage === "CANCELLED" ? note : undefined,
    });
    setBusyId(null);
    if (!res.ok) {
      setNotice({
        id: record.id,
        text: res.error || "Unable to update progress stage.",
        error: true,
      });
      return;
    }
    await loadProgress();
    setNotice({
      id: record.id,
      text: `Progress updated to "${getProgressStageLabel(stage, productionReviewerEnabled)}".`,
    });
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
            <div className="eyebrow">Progress Tracker</div>
            <h1 className="display">Progress Tracking</h1>
            <div className="empty-state">
              <FileText size={40} />
              <h3>Sign in to view your progress records.</h3>
              <p>Track reported inquiries, document requests, and review status.</p>
              <Link href="/login?next=/transactions" className="btn btn-primary">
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
      <AppLayout session={session} pageTitle="Progress Tracker" showSearch={false}>
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">5-Stage Progress Tracker</div>
              <h1>Reported Transaction Progress</h1>
              <p className="muted">
                Follow reported milestones from buyer inquiry through document
                review and completion notes. No money or escrow is processed
                through YuTara.
              </p>
            </div>
          </div>

          <div className="yt-disclaimer-box yt-disclaimer-compact" style={{ marginBottom: 20 }}>
            <div className="yt-disclaimer-lead">
              <Info size={15} aria-hidden="true" />
              <p>{PROGRESS_COMPLETION_DISCLAIMER}</p>
            </div>
          </div>

          {records.length === 0 ? (
            <div className="empty-state">
              <FileText size={40} />
              <h3>No active progress records yet.</h3>
              <p>
                Send an inquiry on a published Panabo City listing to start a
                non-binding progress record.
              </p>
              <Link href="/marketplace" className="btn btn-primary">
                Browse Marketplace
              </Link>
            </div>
          ) : (
            <div className="tx-list">
              {records.map((rec) => {
                const isCancelled = rec.stage === "CANCELLED";
                const currentIdx = PROGRESS_STAGE_ORDER.indexOf(rec.stage);
                const nextStageOptions: { stage: ProgressStage; label: string }[] = [
                  { stage: "DOCUMENTS_REQUESTED", label: "Mark Documents Requested" },
                  { stage: "DOCUMENTS_SUBMITTED", label: "Mark Documents Submitted" },
                  { stage: "RECORDED_COMPLETE", label: "Record Complete (Reported)" },
                ];

                return (
                  <article key={rec.id} className="tx-card fade-up">
                    <div className="tx-card-head">
                      <div
                        className="tx-card-image"
                        style={{
                          backgroundImage: `url(${rec.image})`,
                          backgroundPosition: "center",
                          backgroundSize: "cover",
                        }}
                      />
                      <div className="tx-card-main">
                        <h3>{rec.propertyTitle}</h3>
                        <p className="tx-seller">
                          Buyer: {rec.buyerName} · Seller: {rec.sellerName}
                        </p>
                        <span className="tx-ref">
                          Record {rec.id} · Barangay {rec.barangay}, {rec.city}
                        </span>
                        <span className="tx-ref">
                          Current status:{" "}
                          <strong>
                            {getProgressStageLabel(rec.stage, productionReviewerEnabled)}
                          </strong>
                        </span>
                      </div>
                      <div className="tx-card-amount">
                        <span className="muted" style={{ fontSize: "0.75rem" }}>
                          Seller asking
                        </span>
                        <strong>{formatMoney(rec.askingPrice)}</strong>
                        <span className="muted" style={{ fontSize: "0.72rem" }}>
                          No online payment / escrow
                        </span>
                      </div>
                    </div>

                    <div className="tx-progress" aria-label="Five-stage progress timeline">
                      {PROGRESS_STAGE_ORDER.map((stageKey, idx) => {
                        const done = !isCancelled && currentIdx > idx;
                        const active = !isCancelled && currentIdx === idx;
                        return (
                          <div
                            key={stageKey}
                            className={`tx-step ${done ? "done" : active ? "active" : ""}`}
                          >
                            <span className="tx-step-dot">
                              {done ? <Check size={12} /> : active ? <Clock size={12} /> : null}
                            </span>
                            <span className="tx-step-label">
                              {getProgressStageLabel(stageKey, productionReviewerEnabled)}
                            </span>
                          </div>
                        );
                      })}
                      {isCancelled && (
                        <div className="tx-step cancelled">
                          <span className="tx-step-dot">
                            <Undo2 size={12} />
                          </span>
                          <span className="tx-step-label">Cancelled</span>
                        </div>
                      )}
                    </div>

                    {!rec.brokerReferralAvailable && (
                      <p className="muted" style={{ fontSize: "0.8rem", margin: "10px 0 4px" }}>
                        <strong>Professional referral status:</strong>{" "}
                        {SITE_IDENTITY.referralUnavailableNotice}. Consult an
                        independent PRC-licensed broker or legal counsel for
                        regulated brokerage and title transfer.
                      </p>
                    )}

                    {rec.stage === "RECORDED_COMPLETE" && (
                      <p className="muted" style={{ fontSize: "0.78rem", margin: "6px 0" }}>
                        <em>{PROGRESS_COMPLETION_DISCLAIMER}</em>
                      </p>
                    )}

                    {rec.events.length > 0 && (
                      <ul className="tx-events" style={{ marginTop: 12 }}>
                        {rec.events
                          .slice()
                          .reverse()
                          .slice(0, 5)
                          .map((ev) => (
                            <li key={ev.id}>
                              <span className="tx-actor">{ev.actorRole}</span>
                              <div>
                                <strong>
                                  {getProgressStageLabel(
                                    ev.stage,
                                    productionReviewerEnabled,
                                  )}
                                </strong>
                                <p>{ev.note}</p>
                                <small>{new Date(ev.at).toLocaleString("en-PH")}</small>
                              </div>
                            </li>
                          ))}
                      </ul>
                    )}

                    <div className="tx-card-actions" style={{ flexWrap: "wrap", gap: 8 }}>
                      {!isCancelled &&
                        nextStageOptions
                          .filter((opt) => opt.stage !== rec.stage)
                          .map((opt) => (
                            <button
                              key={opt.stage}
                              type="button"
                              className="btn btn-ghost btn-sm"
                              disabled={busyId === rec.id}
                              onClick={() => void updateStage(rec, opt.stage)}
                            >
                              {opt.label}
                            </button>
                          ))}

                      {isCancelled && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={busyId === rec.id}
                          onClick={() =>
                            void updateStage(
                              rec,
                              "INQUIRY_RECEIVED",
                              "Reopened progress record after correction.",
                            )
                          }
                        >
                          Correct / Reopen Record
                        </button>
                      )}

                      {!isCancelled && (
                        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                          <input
                            type="text"
                            className="form-input"
                            style={{ maxWidth: 220, padding: "6px 10px", fontSize: "0.8rem" }}
                            placeholder="Reason to cancel…"
                            value={cancelNotes[rec.id] ?? ""}
                            onChange={(e) =>
                              setCancelNotes((prev) => ({
                                ...prev,
                                [rec.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="button button-danger"
                            disabled={
                              busyId === rec.id || !(cancelNotes[rec.id] ?? "").trim()
                            }
                            onClick={() =>
                              void updateStage(
                                rec,
                                "CANCELLED",
                                (cancelNotes[rec.id] ?? "").trim(),
                              )
                            }
                          >
                            Cancel
                          </button>
                        </div>
                      )}

                      <Link
                        className="btn btn-primary btn-sm"
                        href={`/marketplace/${rec.propertyId}`}
                      >
                        View Listing <ArrowRight size={14} />
                      </Link>
                    </div>

                    {notice?.id === rec.id && (
                      <p
                        role="status"
                        className={notice.error ? "form-error" : "status-message"}
                        style={{ marginTop: 10 }}
                      >
                        {notice.text}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <div style={{ marginTop: 24 }}>
            <DocumentDisclaimer />
          </div>
        </div>
      </AppLayout>
    </div>
  );
}
