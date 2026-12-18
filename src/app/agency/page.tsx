"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, Lock, Search, ShieldAlert } from "lucide-react";
import { AgencyLayout } from "@/components/AgencyLayout";
import { StatusBadge } from "@/components/StatusBadge";
import { ReviewDialog } from "@/components/ReviewDialog";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { DemoUser, syncServerSession } from "@/lib/demo-auth";
import { isAgencyRole } from "@/lib/agency-service";
import {
  apiGetListingAudit,
  apiGetListings,
  apiReviewListing,
} from "@/lib/api-client";
import { formatMoney, type MarketplaceProperty } from "@/lib/marketplace";
import {
  summarizeDocumentChecklist,
  type DocumentReviewStatus,
  type ListingAuditEntry,
  type RequiredDocKey,
} from "@/lib/listing-workflow";
import { emitPropertiesChange } from "@/lib/property-store";
import { SITE_IDENTITY } from "@/lib/site-config";

const STATUS_FILTERS = [
  { key: "ALL", label: "All records" },
  { key: "PENDING_REVIEW", label: "Pending Review" },
  { key: "UNDER_REVIEW", label: "Under Review" },
  { key: "NEEDS_CORRECTION", label: "Needs Correction" },
  { key: "APPROVED_FOR_PUBLICATION", label: "Approved for Publication" },
  { key: "PUBLISHED", label: "Published" },
  { key: "SUSPENDED_REJECTED", label: "Suspended / Rejected" },
] as const;

export default function ReviewerWorkspacePage() {
  const router = useRouter();
  const [session, setSession] = useState<DemoUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeSection, setActiveSection] = useState("queue");
  const [listings, setListings] = useState<MarketplaceProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [productionReviewerEnabled, setProductionReviewerEnabled] = useState(false);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [auditLogs, setAuditLogs] = useState<ListingAuditEntry[]>([]);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [toast, setToast] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const [queueRes, cfgRes] = await Promise.all([
      apiGetListings("review"),
      fetch("/api/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]);
    if (queueRes.ok && queueRes.data) {
      setListings(queueRes.data.listings);
    }
    if (cfgRes?.flags) {
      setProductionReviewerEnabled(Boolean(cfgRes.flags.productionReviewerEnabled));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void syncServerSession().then((user) => {
      setSession(user);
      setAuthChecked(true);
      if (!user) {
        router.replace("/login?next=/agency");
        return;
      }
      if (!isAgencyRole(user.role)) {
        return;
      }
      void loadQueue();
    });
  }, [router, loadQueue]);

  const loadAuditForListing = useCallback(async (id: number) => {
    const res = await apiGetListingAudit(id);
    if (res.ok && res.data) {
      setAuditLogs(res.data.auditLogs);
    }
  }, []);

  const openInspection = async (listing: MarketplaceProperty) => {
    setSelectedId(listing.id);
    setDialogError("");
    await loadAuditForListing(listing.id);
  };

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedId) ?? null,
    [listings, selectedId],
  );

  const filteredListings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return listings.filter((item) => {
      const wf = item.workflowStatus ?? "PENDING_REVIEW";
      if (activeSection === "published" && wf !== "PUBLISHED") return false;
      if (activeSection === "queue" && statusFilter !== "ALL") {
        if (statusFilter === "SUSPENDED_REJECTED") {
          if (wf !== "SUSPENDED" && wf !== "REJECTED" && wf !== "ARCHIVED") return false;
        } else if (wf !== statusFilter) {
          return false;
        }
      }
      if (!needle) return true;
      return `${item.title} ${item.barangay} ${item.seller} ${item.id}`
        .toLowerCase()
        .includes(needle);
    });
  }, [listings, query, statusFilter, activeSection]);

  const counts = useMemo(() => {
    const pending = listings.filter((l) =>
      ["PENDING_REVIEW", "SUBMITTED", "UNDER_REVIEW"].includes(l.workflowStatus || ""),
    ).length;
    const needsCorrection = listings.filter(
      (l) => l.workflowStatus === "NEEDS_CORRECTION",
    ).length;
    const approved = listings.filter(
      (l) => l.workflowStatus === "APPROVED_FOR_PUBLICATION",
    ).length;
    const published = listings.filter((l) => l.workflowStatus === "PUBLISHED").length;
    return { pending, needsCorrection, approved, published };
  }, [listings]);

  async function runReviewAction(
    action: Parameters<typeof apiReviewListing>[1],
    successMsg: string,
  ) {
    if (!selectedListing) return;
    setDialogBusy(true);
    setDialogError("");
    const res = await apiReviewListing(selectedListing.id, action);
    setDialogBusy(false);

    if (!res.ok) {
      const detail = res.reasons?.length
        ? `${res.error} (${res.reasons.join(" ")})`
        : res.error || "Action blocked by server review rules.";
      setDialogError(detail);
      return;
    }

    await loadQueue();
    await loadAuditForListing(selectedListing.id);
    emitPropertiesChange();
    notify(res.data?.message || successMsg);
  }

  if (!authChecked) {
    return (
      <div className="app-shell" style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}>
        <span className="spinner" />
      </div>
    );
  }

  if (session && !isAgencyRole(session.role)) {
    return (
      <main className="workspace">
        <div className="container" style={{ maxWidth: 680 }}>
          <div className="yt-policy-alert">
            <Lock size={18} aria-hidden="true" />
            <div>
              <strong>Restricted Reviewer Workspace:</strong> Your signed-in role (
              <code>{session.role}</code>) is not authorized to perform document
              review or publication approval. Admin account management and
              standard buyer/seller accounts cannot access the reviewer queue.
            </div>
          </div>
          <button
            type="button"
            className="button button-primary"
            style={{ marginTop: 16 }}
            onClick={() => router.push("/")}
          >
            Return to Home
          </button>
        </div>
      </main>
    );
  }

  const canApprove =
    session?.role === "AGENCY_ADMIN" || session?.role === "AGENCY_OFFICER";

  return (
    <AgencyLayout
      session={session}
      activeSection={activeSection}
      setActiveSection={setActiveSection}
    >
      <div className="rw-container">
        <div className="rw-banner-card">
          <div>
            <div className="rw-eyebrow">
              {productionReviewerEnabled
                ? "Authorized Partner Broker Mode"
                : "Simulated Reviewer Workspace (Demo Mode)"}
            </div>
            <h1>Document Review &amp; Publication Gate</h1>
            <p>
              Inspect seller-submitted sample records individually before
              approving publication. Uploading files alone never approves a
              listing.
            </p>
          </div>
          <div className="rw-kpi-row">
            <div className="rw-kpi">
              <span>Pending / In Review</span>
              <strong>{counts.pending}</strong>
            </div>
            <div className="rw-kpi">
              <span>Needs Correction</span>
              <strong>{counts.needsCorrection}</strong>
            </div>
            <div className="rw-kpi">
              <span>Approved (Unpublished)</span>
              <strong>{counts.approved}</strong>
            </div>
            <div className="rw-kpi">
              <span>Published</span>
              <strong>{counts.published}</strong>
            </div>
          </div>
        </div>

        {activeSection !== "audit" ? (
          <>
            <div className="rw-toolbar">
              <label className="rw-search-box">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search by listing title, barangay, seller, or ID…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>

              {activeSection === "queue" && (
                <div className="rw-filter-pills" role="tablist" aria-label="Filter queue by status">
                  {STATUS_FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={`rw-pill ${statusFilter === f.key ? "active" : ""}`}
                      onClick={() => setStatusFilter(f.key)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <div className="empty-state">
                <span className="spinner" />
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="rw-empty-card">
                <ClipboardList size={28} aria-hidden="true" />
                <h3>No matching listings in this view</h3>
                <p>Adjust your search query or status filter.</p>
              </div>
            ) : (
              <div className="rw-table-card">
                <table className="rw-table">
                  <thead>
                    <tr>
                      <th>Listing &amp; Location</th>
                      <th>Seller &amp; Asking</th>
                      <th>Document Checklist</th>
                      <th>Listing Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredListings.map((item) => {
                      const wf = item.workflowStatus ?? "PENDING_REVIEW";
                      const summary = summarizeDocumentChecklist(item.documents ?? []);
                      return (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.title}</strong>
                            <div className="rw-cell-sub">
                              #{item.id} · v{item.version ?? 1} · Barangay {item.barangay}, Panabo City ·{" "}
                              {item.area.toLocaleString()} sqm
                            </div>
                          </td>
                          <td>
                            <strong>{item.seller}</strong>
                            <div className="rw-cell-sub">{formatMoney(item.price)}</div>
                          </td>
                          <td>
                            <div
                              className={`rw-checklist-chip ${
                                summary.isCompleteForApproval ? "complete" : "incomplete"
                              }`}
                            >
                              {summary.summaryText}
                            </div>
                            {item.discrepancyFlags && item.discrepancyFlags.length > 0 && (
                              <div className="rw-flag-text">
                                <ShieldAlert size={12} aria-hidden="true" />{" "}
                                {item.discrepancyFlags.length} open discrepancy flag(s)
                              </div>
                            )}
                          </td>
                          <td>
                            <StatusBadge status={wf} />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="rw-btn rw-btn-primary"
                              onClick={() => void openInspection(item)}
                            >
                              Inspect Records
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <div className="rw-table-card" style={{ padding: 22 }}>
            <h2 style={{ marginTop: 0, color: "#142553" }}>
              Production Readiness Release Gates
            </h2>
            <p className="muted">
              Server-side release gates keep production partner-broker review
              and live referrals disabled until every formal readiness item is
              confirmed:
            </p>
            <ul className="rw-gate-list">
              <li>
                <CheckCircle2 size={15} /> Current Mode:{" "}
                <strong>
                  {productionReviewerEnabled
                    ? "Authorized Partner Broker Active"
                    : "Isolated Demo Mode (Demo document review)"}
                </strong>
              </li>
              <li>
                <ShieldAlert size={15} /> Written collaboration agreement:{" "}
                <strong>Pending confirmation</strong> ({SITE_IDENTITY.proposedCollaborationLabel})
              </li>
              <li>
                <ShieldAlert size={15} /> PRC broker license &amp; credential check:{" "}
                <strong>Pending verification</strong>
              </li>
              <li>
                <ShieldAlert size={15} /> RA 9646 / RA 10173 legal &amp; privacy review:{" "}
                <strong>Pending counsel approval</strong>
              </li>
            </ul>
            <DocumentDisclaimer />
          </div>
        )}
      </div>

      {selectedListing && (
        <ReviewDialog
          listing={selectedListing}
          auditLogs={auditLogs}
          canApprove={canApprove}
          productionReviewerEnabled={productionReviewerEnabled}
          busy={dialogBusy}
          error={dialogError}
          onClose={() => setSelectedId(null)}
          onDocumentDecision={async (
            key: RequiredDocKey,
            status: DocumentReviewStatus,
            note: string,
          ) => {
            await runReviewAction(
              {
                action: "review_document",
                documentKey: key,
                documentStatus: status,
                note,
              },
              `Updated ${key.replaceAll("_", " ")} status to ${status}.`,
            );
          }}
          onFlagDiscrepancy={async (discrepancy: string) => {
            await runReviewAction(
              { action: "flag_discrepancy", discrepancy },
              "Discrepancy flagged — publication blocked until resolved.",
            );
          }}
          onResolveDiscrepancies={async () => {
            await runReviewAction(
              { action: "resolve_discrepancies" },
              "Discrepancies marked resolved.",
            );
          }}
          onRequestCorrection={async (reason: string) => {
            await runReviewAction(
              { action: "request_correction", reason },
              "Correction requested from seller.",
            );
          }}
          onApproveForPublication={async (reason: string) => {
            await runReviewAction(
              { action: "approve_for_publication", reason },
              "Listing Approved for Publication (ready to publish).",
            );
          }}
          onPublish={async (reason: string) => {
            await runReviewAction(
              { action: "publish", reason },
              "Listing published to public Panabo marketplace.",
            );
          }}
          onSuspendOrReject={async (action, reason) => {
            await runReviewAction(
              { action, reason, confirmDestructive: true },
              "Listing unpublished immediately from all public views.",
            );
          }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </AgencyLayout>
  );
}
