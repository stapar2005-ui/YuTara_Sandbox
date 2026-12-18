"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Flag,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import type { MarketplaceProperty } from "@/lib/marketplace";
import { apiModerateListing } from "@/lib/api-client";
import { emitPropertiesChange } from "@/lib/property-store";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import type { DemoRole } from "@/lib/demo-auth";

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  role: DemoRole;
  status: "ACTIVE" | "SUSPENDED";
  isSeededDemo: boolean;
  createdAt: string;
}

interface AdminReportRow {
  id: string;
  propertyId: number;
  propertyTitle: string;
  category: string;
  details: string;
  reporterEmail: string;
  status: "OPEN" | "ESCALATED" | "RESOLVED" | "DISMISSED";
  createdAt: string;
}

interface AdminOverview {
  counts: {
    totalListings: number;
    publishedListings: number;
    pendingReviewListings: number;
    totalUsers: number;
    openReports: number;
    inquiries: number;
    pricingFeedback: number;
  };
  listings: MarketplaceProperty[];
  users: AdminUserRow[];
  reports: AdminReportRow[];
}

export function AdminView() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"listings" | "users" | "reports">("listings");
  const [toast, setToast] = useState("");

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<MarketplaceProperty | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendConfirmed, setSuspendConfirmed] = useState(false);

  // Create account modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<DemoRole>("USER");
  const [createError, setCreateError] = useState("");
  const [busy, setBusy] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  };

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const json = (await res.json()) as AdminOverview & { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to load administrator overview.");
        setLoading(false);
        return;
      }
      setOverview(json);
    } catch {
      setError("Network error while loading admin overview.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadOverview]);

  async function handleSuspendSubmit() {
    if (!suspendTarget || !suspendConfirmed || suspendReason.trim().length < 5) return;
    setBusy(true);
    const res = await apiModerateListing(suspendTarget.id, {
      action: "suspend",
      reason: suspendReason.trim(),
      confirmDestructive: true,
    });
    setBusy(false);
    if (!res.ok) {
      notify(res.error || "Unable to suspend listing.");
      return;
    }
    setSuspendTarget(null);
    setSuspendReason("");
    setSuspendConfirmed(false);
    await loadOverview();
    emitPropertiesChange();
    notify("Listing suspended and removed from public views immediately.");
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreateError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setCreateError(json.error || "Could not create account.");
        setBusy(false);
        return;
      }
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("USER");
      await loadOverview();
      notify("Sandbox account created.");
    } catch {
      setCreateError("Network error creating account.");
    }
    setBusy(false);
  }

  async function toggleUserStatus(user: AdminUserRow) {
    const nextStatus = user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, status: nextStatus }),
    });
    if (res.ok) {
      await loadOverview();
      notify(`Updated ${user.email} to ${nextStatus}.`);
    } else {
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      notify(json.error || "Could not update account status.");
    }
  }

  async function handleReportAction(
    reportId: string,
    status: "ESCALATED" | "RESOLVED" | "DISMISSED",
  ) {
    const res = await fetch(`/api/reports/${reportId}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOverview();
      notify(`Report marked ${status}.`);
    }
  }

  async function handleResetSandbox() {
    if (
      !window.confirm(
        "Reset isolated Demo sandbox records back to initial seeded fixtures?",
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/reset", {
      method: "POST",
      credentials: "same-origin",
    });
    if (res.ok) {
      await loadOverview();
      emitPropertiesChange();
      notify("Isolated demo sandbox reset.");
    }
  }

  if (loading) {
    return (
      <div className="workspace">
        <div className="container">
          <div className="empty-state">
            <span className="spinner" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="workspace">
        <div className="container">
          <div className="yt-policy-alert" role="alert">
            <Lock size={18} aria-hidden="true" />
            <div>{error || "Administrator access required."}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace">
      <div className="container">
        <div className="section-heading" style={{ alignItems: "flex-start" }}>
          <div>
            <div className="eyebrow">Admin Console · Account &amp; Moderation Scope</div>
            <h1 className="display">Platform Administration</h1>
            <p className="muted" style={{ maxWidth: 660 }}>
              Manage demo accounts, roles, suspicious-listing reports, and
              safety suspensions.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setCreateOpen(true)}
            >
              <Plus size={15} /> Create Account
            </button>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => void loadOverview()}
            >
              <RefreshCw size={15} /> Refresh
            </button>
            <button
              type="button"
              className="button button-danger"
              onClick={() => void handleResetSandbox()}
            >
              <Trash2 size={15} /> Reset Demo Data
            </button>
          </div>
        </div>

        <div className="yt-disclaimer-box yt-disclaimer-compact" style={{ marginBottom: 20 }}>
          <div className="yt-disclaimer-lead">
            <ShieldAlert size={15} aria-hidden="true" />
            <p>
              <strong>Separation of duties:</strong> Admin account management
              does not qualify an administrator to perform professional real
              estate document review or bypass the publication gate. Document
              approval is strictly restricted to assigned reviewer roles.
            </p>
          </div>
        </div>

        <div className="stats">
          <div className="stat">
            <span>Published listings</span>
            <strong>{overview.counts.publishedListings}</strong>
          </div>
          <div className="stat">
            <span>In review / correction</span>
            <strong>{overview.counts.pendingReviewListings}</strong>
          </div>
          <div className="stat">
            <span>Accounts</span>
            <strong>{overview.counts.totalUsers}</strong>
          </div>
          <div className="stat">
            <span>Open reports</span>
            <strong>{overview.counts.openReports}</strong>
          </div>
          <div className="stat">
            <span>Pricing feedback</span>
            <strong>{overview.counts.pricingFeedback}</strong>
          </div>
        </div>

        <div className="seller-tabs" style={{ marginTop: 22 }}>
          <button
            type="button"
            className={activeTab === "listings" ? "active" : ""}
            onClick={() => setActiveTab("listings")}
          >
            Listing Moderation ({overview.listings.length})
          </button>
          <button
            type="button"
            className={activeTab === "users" ? "active" : ""}
            onClick={() => setActiveTab("users")}
          >
            <Users size={14} /> Accounts &amp; Roles ({overview.users.length})
          </button>
          <button
            type="button"
            className={activeTab === "reports" ? "active" : ""}
            onClick={() => setActiveTab("reports")}
          >
            <Flag size={14} /> Suspicious Reports ({overview.reports.length})
          </button>
        </div>

        {activeTab === "listings" && (
          <div id="land-listings" className="table-wrap" style={{ marginTop: 16 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Seller</th>
                  <th>Checklist</th>
                  <th>Workflow Status</th>
                  <th>Moderation</th>
                </tr>
              </thead>
              <tbody>
                {overview.listings.map((item) => {
                  const wf = item.workflowStatus ?? "PENDING_REVIEW";
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.title}</strong>
                        <br />
                        <span className="muted">
                          #{item.id} · Barangay {item.barangay}, {item.city}
                        </span>
                      </td>
                      <td>
                        <strong>{item.seller}</strong>
                        {item.sellerEmail && (
                          <>
                            <br />
                            <span className="muted">{item.sellerEmail}</span>
                          </>
                        )}
                      </td>
                      <td>
                        <span className="muted" style={{ fontSize: "0.8rem" }}>
                          {item.documentChecklistSummary?.summaryText || "—"}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={wf} />
                      </td>
                      <td>
                        {wf !== "SUSPENDED" ? (
                          <button
                            type="button"
                            className="button button-danger"
                            onClick={() => {
                              setSuspendTarget(item);
                              setSuspendReason("");
                              setSuspendConfirmed(false);
                            }}
                          >
                            Suspend
                          </button>
                        ) : (
                          <span className="muted" style={{ fontSize: "0.78rem" }}>
                            {item.suspensionReason || "Suspended"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "users" && (
          <div id="user-registrations" className="table-wrap" style={{ marginTop: 16 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {overview.users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <code>{user.role}</code>
                    </td>
                    <td>
                      <span
                        className={`yt-status-pill ${
                          user.status === "ACTIVE" ? "yt-status-green" : "yt-status-red"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="button button-ghost"
                        onClick={() => void toggleUserStatus(user)}
                      >
                        {user.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "reports" && (
          <div className="table-wrap" style={{ marginTop: 16 }}>
            {overview.reports.length === 0 ? (
              <div className="empty-dashboard">
                <Flag size={24} />
                <p className="muted">No suspicious-listing reports submitted yet.</p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Listing</th>
                    <th>Category &amp; Details</th>
                    <th>Status</th>
                    <th>Escalation</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.reports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <strong>{report.propertyTitle}</strong>
                        <br />
                        <span className="muted">Listing #{report.propertyId}</span>
                      </td>
                      <td>
                        <strong>{report.category.replaceAll("_", " ")}</strong>
                        <br />
                        <span className="muted">{report.details}</span>
                      </td>
                      <td>{report.status}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="button button-primary"
                            onClick={() => void handleReportAction(report.id, "ESCALATED")}
                          >
                            Escalate to Reviewer
                          </button>
                          <button
                            type="button"
                            className="button button-ghost"
                            onClick={() => void handleReportAction(report.id, "RESOLVED")}
                          >
                            Resolve
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {suspendTarget && (
        <Modal
          title={`Suspend Listing #${suspendTarget.id}`}
          onClose={() => setSuspendTarget(null)}
        >
          <div className="yt-correction-banner" style={{ marginBottom: 12 }}>
            <AlertTriangle size={15} aria-hidden="true" />
            <span>
              Suspending <strong>{suspendTarget.title}</strong> removes it
              immediately from public listings, map pins, search results, and
              direct URLs.
            </span>
          </div>
          <label className="form-label">
            Suspension reason (required, min. 5 characters)
            <textarea
              className="form-input form-textarea"
              rows={3}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="e.g. Escalated ownership discrepancy report pending qualified verification."
            />
          </label>
          <label className="check-label" style={{ marginTop: 10 }}>
            <input
              type="checkbox"
              checked={suspendConfirmed}
              onChange={(e) => setSuspendConfirmed(e.target.checked)}
            />
            <span>I confirm this moderation suspension and audit entry.</span>
          </label>
          <div className="modal-foot">
            <button
              type="button"
              className="button button-ghost"
              onClick={() => setSuspendTarget(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-danger"
              disabled={busy || !suspendConfirmed || suspendReason.trim().length < 5}
              onClick={() => void handleSuspendSubmit()}
            >
              {busy ? "Suspending…" : "Confirm Suspension"}
            </button>
          </div>
        </Modal>
      )}

      {createOpen && (
        <Modal title="Create Sandbox Account" onClose={() => setCreateOpen(false)}>
          <form onSubmit={handleCreateUser} className="form-grid">
            {createError && (
              <p className="form-error" role="alert" style={{ gridColumn: "1 / -1" }}>
                {createError}
              </p>
            )}
            <label style={{ gridColumn: "1 / -1" }}>
              Full name
              <input
                className="form-input"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Email address
              <input
                className="form-input"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Password (min. 8 chars)
              <input
                className="form-input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </label>
            <label>
              Role
              <select
                className="form-input"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as DemoRole)}
              >
                <option value="USER">USER (Buyer / Seller)</option>
                <option value="AGENCY_OFFICER">AGENCY_OFFICER (Demo Reviewer)</option>
                <option value="AGENCY_ADMIN">AGENCY_ADMIN (Demo Reviewer Lead)</option>
                <option value="ADMIN">ADMIN (Account / Moderation)</option>
              </select>
            </label>
            <div className="modal-foot" style={{ gridColumn: "1 / -1" }}>
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="button button-primary" disabled={busy}>
                {busy ? "Creating…" : "Create Account"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
