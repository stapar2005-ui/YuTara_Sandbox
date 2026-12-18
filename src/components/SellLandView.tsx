"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Edit3,
  FileCheck2,
  FilePlus2,
  Inbox,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { money, Property, type RoadAccess } from "@/lib/marketplace";
import {
  apiCreateListing,
  apiGetInquiries,
  apiGetListings,
  apiReplyInquiry,
  apiUpdateListing,
  apiUploadListingDocument,
  type ApiInquiry,
} from "@/lib/api-client";
import {
  OWNERSHIP_CAPACITY_LABELS,
  REQUIRED_DOCUMENT_SPECS,
  summarizeDocumentChecklist,
  type OwnershipCapacity,
  type RequiredDocKey,
} from "@/lib/listing-workflow";
import { PANABO_BARANGAYS, YUTARA_SERVICE_AREA } from "@/lib/yutara-config";
import { emitPropertiesChange } from "@/lib/property-store";
import { StatusBadge } from "@/components/StatusBadge";
import { ReviewChecklist } from "@/components/ReviewChecklist";
import { DocumentDisclaimer } from "@/components/DocumentDisclaimer";
import { Modal } from "@/components/Modal";

export type SellerTab = "listings" | "new" | "inquiries";

type DraftFormState = {
  title: string;
  propertyType: string;
  barangay: string;
  price: string;
  area: string;
  roadAccess: RoadAccess;
  utilities: string;
  description: string;
  image: string;
  ownershipCapacity: OwnershipCapacity;
  authorityReference: string;
  ownershipDeclared: boolean;
  documents: Partial<Record<RequiredDocKey, { fileName: string; fileSizeBytes: number }>>;
};

const EMPTY_FORM: DraftFormState = {
  title: "",
  propertyType: "Residential",
  barangay: "Gredu",
  price: "",
  area: "",
  roadAccess: "BARANGAY_ROAD",
  utilities: "",
  description: "",
  image: "",
  ownershipCapacity: "REGISTERED_OWNER",
  authorityReference: "",
  ownershipDeclared: false,
  documents: {},
};

const STEP_LABELS = [
  "Property details",
  "Ownership / authority",
  "Documents",
  "Review and submit",
] as const;

export function SellLandView({
  tab,
  setTab,
  sellerEmail,
  onBack,
  onListingsChanged,
}: {
  tab: SellerTab;
  setTab: (tab: SellerTab) => void;
  sellerEmail: string;
  onBack: () => void;
  onListingsChanged?: () => void;
}) {
  const [myListings, setMyListings] = useState<Property[]>([]);
  const [inquiries, setInquiries] = useState<ApiInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<DraftFormState>(EMPTY_FORM);
  const [validationError, setValidationError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  // Correction / editing modal for an existing seller listing
  const [manageListing, setManageListing] = useState<Property | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editArea, setEditArea] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [manageBusy, setManageBusy] = useState(false);
  const [manageError, setManageError] = useState("");
  const [manageNotice, setManageNotice] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3500);
  };

  const loadSellerData = useCallback(async () => {
    setLoading(true);
    const [listingsRes, inqRes] = await Promise.all([
      apiGetListings("mine"),
      apiGetInquiries(),
    ]);
    if (listingsRes.ok && listingsRes.data) {
      setMyListings(listingsRes.data.listings);
      setManageListing((current) =>
        current
          ? listingsRes.data!.listings.find((l) => l.id === current.id) ?? current
          : null,
      );
    }
    if (inqRes.ok && inqRes.data) {
      setInquiries(
        inqRes.data.inquiries.filter(
          (i) => i.sellerEmail.toLowerCase() === sellerEmail.toLowerCase(),
        ),
      );
    }
    setLoading(false);
  }, [sellerEmail]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadSellerData();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadSellerData]);

  const publishedCount = myListings.filter(
    (item) => item.workflowStatus === "PUBLISHED",
  ).length;
  const pendingCount = myListings.filter((item) =>
    ["DRAFT", "SUBMITTED", "PENDING_REVIEW", "UNDER_REVIEW", "NEEDS_CORRECTION"].includes(
      item.workflowStatus || "",
    ),
  ).length;
  const newInquiriesCount = inquiries.filter((i) => i.status === "NEW").length;

  function validateStep1(): boolean {
    if (form.title.trim().length < 6) {
      setValidationError("Enter a listing title (at least 6 characters).");
      return false;
    }
    const numericPrice = Number(form.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setValidationError("Enter a seller asking price in PHP greater than 0.");
      return false;
    }
    const numericArea = Number(form.area);
    if (!Number.isFinite(numericArea) || numericArea <= 0) {
      setValidationError("Enter a valid lot area in square meters greater than 0.");
      return false;
    }
    if (form.description.trim().length < 15) {
      setValidationError("Enter a clear property description (at least 15 characters).");
      return false;
    }
    setValidationError("");
    return true;
  }

  function validateStep2(): boolean {
    if (
      form.ownershipCapacity !== "REGISTERED_OWNER" &&
      form.authorityReference.trim().length < 3
    ) {
      setValidationError(
        "Provide a reference label for your written authority to represent or sell this property.",
      );
      return false;
    }
    if (!form.ownershipDeclared) {
      setValidationError(
        "Please confirm your seller ownership/authority declaration before continuing.",
      );
      return false;
    }
    setValidationError("");
    return true;
  }

  function handleNextStep() {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setValidationError("");
    setStep((s) => Math.min(4, s + 1));
  }

  async function handleSubmitListing(submitForReview: boolean) {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (submitForReview && !validateStep2()) {
      setStep(2);
      return;
    }

    setSubmitting(true);
    setValidationError("");
    const res = await apiCreateListing({
      title: form.title.trim(),
      propertyType: form.propertyType,
      barangay: form.barangay,
      price: Number(form.price),
      area: Number(form.area),
      roadAccess: form.roadAccess,
      utilities: form.utilities.trim() || undefined,
      description: form.description.trim(),
      ownershipCapacity: form.ownershipCapacity,
      authorityReference: form.authorityReference.trim() || undefined,
      ownershipDeclared: form.ownershipDeclared,
      submitForReview,
      image: form.image || undefined,
      documents: form.documents,
    });
    setSubmitting(false);

    if (!res.ok) {
      setValidationError(res.error || "Failed to save listing.");
      return;
    }

    setForm(EMPTY_FORM);
    setStep(1);
    setTab("listings");
    await loadSellerData();
    emitPropertiesChange();
    onListingsChanged?.();
    notify(
      res.data?.message ||
        "Listing saved privately for document review. It will not appear publicly until approved.",
    );
  }

  function openManageModal(listing: Property) {
    setManageListing(listing);
    setEditTitle(listing.title);
    setEditPrice(String(listing.price));
    setEditArea(String(listing.area));
    setEditDescription(listing.description);
    setManageError("");
    setManageNotice("");
  }

  async function handleAttachSampleDoc(docKey: RequiredDocKey, fileName: string) {
    if (!manageListing) return;
    setManageBusy(true);
    setManageError("");
    setManageNotice("");
    const res = await apiUploadListingDocument(manageListing.id, {
      documentKey: docKey,
      fileName,
      mimeType: "application/pdf",
      fileSizeBytes: 96_000,
    });
    setManageBusy(false);
    if (!res.ok) {
      setManageError(res.error || "Could not attach sample placeholder.");
      return;
    }
    setManageNotice(
      res.data?.message || "Sample document placeholder uploaded for review.",
    );
    await loadSellerData();
    emitPropertiesChange();
    onListingsChanged?.();
  }

  async function handleSaveMaterialEdit(resubmitForReview: boolean) {
    if (!manageListing) return;
    setManageBusy(true);
    setManageError("");
    setManageNotice("");
    const res = await apiUpdateListing(manageListing.id, {
      title: editTitle.trim(),
      price: Number(editPrice),
      area: Number(editArea),
      description: editDescription.trim(),
      resubmitForReview,
    });
    setManageBusy(false);
    if (!res.ok) {
      setManageError(res.error || "Could not update listing.");
      return;
    }
    setManageNotice(res.data?.message || "Listing updated.");
    await loadSellerData();
    emitPropertiesChange();
    onListingsChanged?.();
  }

  async function handleReply(inquiryId: string) {
    const text = (replies[inquiryId] || "").trim();
    if (!text) return;
    const res = await apiReplyInquiry(inquiryId, text);
    if (res.ok) {
      setReplies((prev) => ({ ...prev, [inquiryId]: "" }));
      await loadSellerData();
      notify("Reply sent to prospective buyer.");
    } else {
      notify(res.error || "Unable to send reply.");
    }
  }

  const attachedCount = Object.values(form.documents).filter(Boolean).length;

  return (
    <div className="workspace">
      <div className="container">
        <button className="back-button sell-back" onClick={onBack}>
          <ArrowLeft size={16} /> Back to marketplace
        </button>

        <div className="eyebrow">Seller Workspace · Pre-Publication Review Gate</div>
        <h1 className="display">Submit &amp; manage Panabo land listings</h1>
        <p className="muted" style={{ maxWidth: 680 }}>
          New or edited listings remain <strong>private</strong> until required
          documents and seller authority are reviewed and explicitly approved
          for publication.
        </p>

        <div className="stats">
          <div className="stat">
            <span>Published listings</span>
            <strong>{publishedCount}</strong>
          </div>
          <div className="stat">
            <span>Draft / in review</span>
            <strong>{pendingCount}</strong>
          </div>
          <div className="stat">
            <span>New buyer inquiries</span>
            <strong>{newInquiriesCount}</strong>
          </div>
        </div>

        <div className="seller-tabs">
          <button
            type="button"
            className={tab === "listings" ? "active" : ""}
            onClick={() => setTab("listings")}
          >
            <Inbox size={15} /> My listings ({myListings.length})
          </button>
          <button
            type="button"
            className={tab === "new" ? "active" : ""}
            onClick={() => setTab("new")}
          >
            <Plus size={15} /> Submit listing
          </button>
          <button
            type="button"
            className={tab === "inquiries" ? "active" : ""}
            onClick={() => setTab("inquiries")}
          >
            <MessageCircle size={15} /> Buyer inquiries ({inquiries.length})
          </button>
        </div>

        {tab === "listings" && (
          <section>
            {loading ? (
              <div className="empty-state">
                <span className="spinner" />
              </div>
            ) : myListings.length === 0 ? (
              <div className="table-wrap empty-dashboard">
                <FileCheck2 size={26} />
                <h3>No listings submitted yet</h3>
                <p className="muted">
                  Use the 4-step submission form to draft a Panabo City listing
                  for document completeness review.
                </p>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => setTab("new")}
                >
                  Submit listing <ArrowRight size={15} />
                </button>
              </div>
            ) : (
              <div className="seller-listing-grid">
                {myListings.map((property) => {
                  const wf = property.workflowStatus ?? "PENDING_REVIEW";
                  const checklist = summarizeDocumentChecklist(
                    property.documents ?? [],
                  );
                  return (
                    <article className="seller-listing-card" key={property.id}>
                      <div
                        className="seller-listing-image"
                        style={{
                          backgroundImage: `url(${property.image})`,
                          backgroundPosition: property.imagePosition || "center",
                        }}
                      />
                      <div className="seller-listing-body">
                        <div className="badge-row" style={{ flexWrap: "wrap", gap: 6 }}>
                          <StatusBadge status={wf} />
                          {wf !== "PUBLISHED" && (
                            <span className="yt-private-chip">Private (Not public)</span>
                          )}
                        </div>
                        <h3>{property.title}</h3>
                        <p className="property-location">
                          <MapPin size={14} /> {property.barangay}, {property.city}
                        </p>
                        <div className="property-meta">
                          <span className="price">{money(property.price)}</span>
                          <span className="area">
                            {property.area.toLocaleString()} sqm
                          </span>
                        </div>
                        <p className="muted" style={{ fontSize: "0.78rem", margin: "8px 0" }}>
                          <strong>Checklist:</strong> {checklist.summaryText}
                        </p>
                        {property.correctionSummary && (
                          <div className="yt-correction-banner">
                            <AlertTriangle size={14} aria-hidden="true" />
                            <span>
                              <strong>Correction requested:</strong>{" "}
                              {property.correctionSummary}
                            </span>
                          </div>
                        )}
                        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="button button-primary"
                            onClick={() => openManageModal(property)}
                          >
                            <Edit3 size={14} /> Manage &amp; Documents
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === "new" && (
          <section>
            <div className="section-heading">
              <div>
                <div className="eyebrow">4-Step Seller Intake</div>
                <h2 className="display">Submit land for publication review</h2>
              </div>
              <p className="muted">
                All facts entered here are clearly labeled as seller-reported.
                New listings stay private until all 4 required records pass
                authorized review.
              </p>
            </div>

            <div className="table-wrap" style={{ padding: 22 }}>
              <div className="sell-stepper" role="tablist" aria-label="Listing submission steps">
                {STEP_LABELS.map((label, index) => {
                  const target = index + 1;
                  return (
                    <button
                      type="button"
                      key={label}
                      className={
                        step === target
                          ? "active"
                          : step > target
                            ? "complete"
                            : ""
                      }
                      onClick={() => {
                        if (target < step) setStep(target);
                      }}
                    >
                      <span>{target}</span>
                      {label}
                    </button>
                  );
                })}
              </div>

              {validationError && (
                <div className="status-message reservation-error" role="alert" style={{ marginBottom: 16 }}>
                  {validationError}
                </div>
              )}

              {step === 1 && (
                <div
                  className="form-grid"
                  style={{
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  }}
                >
                  <label>
                    Listing title (seller-reported)
                    <input
                      className="form-input"
                      maxLength={120}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Corner residential lot near barangay hall"
                    />
                  </label>
                  <label>
                    Category
                    <select
                      className="form-input"
                      value={form.propertyType}
                      onChange={(e) =>
                        setForm({ ...form, propertyType: e.target.value })
                      }
                    >
                      <option value="Residential">Residential</option>
                      <option value="Agricultural">Agricultural</option>
                      <option value="Commercial">Commercial</option>
                    </select>
                  </label>
                  <label>
                    Panabo City Barangay (40 official barangays)
                    <select
                      className="form-input"
                      value={form.barangay}
                      onChange={(e) =>
                        setForm({ ...form, barangay: e.target.value })
                      }
                    >
                      {PANABO_BARANGAYS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Service area
                    <input
                      className="form-input"
                      value={`${YUTARA_SERVICE_AREA.city}, ${YUTARA_SERVICE_AREA.province}`}
                      readOnly
                    />
                  </label>
                  <label>
                    Seller asking price (PHP)
                    <input
                      className="form-input"
                      type="number"
                      min={1}
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="e.g. 2500000"
                    />
                  </label>
                  <label>
                    Lot area (sqm)
                    <input
                      className="form-input"
                      type="number"
                      min={1}
                      value={form.area}
                      onChange={(e) => setForm({ ...form, area: e.target.value })}
                      placeholder="e.g. 250"
                    />
                  </label>
                  <label>
                    Road access
                    <select
                      className="form-input"
                      value={form.roadAccess}
                      onChange={(e) =>
                        setForm({ ...form, roadAccess: e.target.value as RoadAccess })
                      }
                    >
                      <option value="BARANGAY_ROAD">Barangay Road</option>
                      <option value="NATIONAL_ROAD">National Road</option>
                      <option value="PRIVATE_ROAD">Private Road</option>
                      <option value="NONE_SPECIFIED">Not specified</option>
                    </select>
                  </label>
                  <label>
                    Utilities (water, power, drainage)
                    <input
                      className="form-input"
                      maxLength={200}
                      value={form.utilities}
                      onChange={(e) =>
                        setForm({ ...form, utilities: e.target.value })
                      }
                      placeholder="e.g. Water and electric posts along street"
                    />
                  </label>
                  <label style={{ gridColumn: "1 / -1" }}>
                    Clear property description
                    <textarea
                      className="form-input form-textarea"
                      maxLength={2000}
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      placeholder="Describe lot terrain, frontage, neighborhood context, and any seller-reported details (min. 15 characters)."
                    />
                  </label>
                  <label style={{ gridColumn: "1 / -1" }}>
                    Property photo (optional in Demo — illustrative sample used if omitted)
                    <input
                      className="form-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await resizeImage(file);
                        setForm((prev) => ({ ...prev, image: dataUrl }));
                      }}
                    />
                  </label>
                </div>
              )}

              {step === 2 && (
                <div className="form-grid">
                  <label style={{ gridColumn: "1 / -1" }}>
                    Ownership or authority to sell
                    <select
                      className="form-input"
                      value={form.ownershipCapacity}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          ownershipCapacity: e.target.value as OwnershipCapacity,
                        })
                      }
                    >
                      {(Object.keys(OWNERSHIP_CAPACITY_LABELS) as OwnershipCapacity[]).map(
                        (cap) => (
                          <option key={cap} value={cap}>
                            {OWNERSHIP_CAPACITY_LABELS[cap]}
                          </option>
                        ),
                      )}
                    </select>
                  </label>

                  <label style={{ gridColumn: "1 / -1" }}>
                    Written authority reference label{" "}
                    {form.ownershipCapacity === "REGISTERED_OWNER"
                      ? "(optional for registered owners)"
                      : "(required for representatives)"}
                    <input
                      className="form-input"
                      maxLength={120}
                      value={form.authorityReference}
                      onChange={(e) =>
                        setForm({ ...form, authorityReference: e.target.value })
                      }
                      placeholder="e.g. Sample SPA Reference #DEMO-2026 (do not enter real ID numbers)"
                    />
                  </label>

                  <label className="check-label" style={{ gridColumn: "1 / -1" }}>
                    <input
                      type="checkbox"
                      checked={form.ownershipDeclared}
                      onChange={(e) =>
                        setForm({ ...form, ownershipDeclared: e.target.checked })
                      }
                    />
                    <span>
                      I confirm these property details are seller-reported and
                      located within Panabo City, Davao del Norte. I understand
                      this listing will stay private until all required records
                      are reviewed and approved for publication.
                    </span>
                  </label>
                </div>
              )}

              {step === 3 && (
                <div>
                  <div className="yt-policy-alert" style={{ marginBottom: 16 }}>
                    <ShieldAlert size={18} aria-hidden="true" />
                    <div>
                      <strong>Demo Sandbox Rule — Sample Placeholders Only:</strong>{" "}
                      Do NOT upload genuine National ID (PhilSys) scans, real
                      government IDs, real land titles, or third-party personal
                      data here. Attach synthetic sample placeholders below (you
                      may also leave items missing to test the blocked
                      publication gate).
                    </div>
                  </div>

                  <p className="muted" style={{ fontSize: "0.85rem", marginBottom: 12 }}>
                    Attached sample placeholders: <strong>{attachedCount} of 4</strong>.
                    Uploading placeholders alone never auto-approves a listing.
                  </p>

                  <div className="yt-checklist-rows">
                    {REQUIRED_DOCUMENT_SPECS.map((spec) => {
                      const attached = form.documents[spec.key];
                      return (
                        <div className="yt-checklist-row" key={spec.key}>
                          <div className="yt-checklist-row-head">
                            <div>
                              <strong>{spec.label}</strong>
                              <p className="yt-checklist-row-meta">{spec.description}</p>
                              {attached && (
                                <p className="yt-checklist-note">
                                  Attached sample: <code>{attached.fileName}</code>
                                </p>
                              )}
                            </div>
                            <StatusBadge
                              status={attached ? "SUBMITTED" : "NOT_SUBMITTED"}
                            />
                          </div>
                          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="button button-primary"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  documents: {
                                    ...prev.documents,
                                    [spec.key]: {
                                      fileName: spec.demoSampleName,
                                      fileSizeBytes: 88_000,
                                    },
                                  },
                                }))
                              }
                            >
                              <FilePlus2 size={14} /> Attach demo sample placeholder
                            </button>
                            {attached && (
                              <button
                                type="button"
                                className="button button-ghost"
                                onClick={() =>
                                  setForm((prev) => {
                                    const nextDocs = { ...prev.documents };
                                    delete nextDocs[spec.key];
                                    return { ...prev, documents: nextDocs };
                                  })
                                }
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="review-panel">
                  <div className="review-row">
                    <span>Seller-reported title</span>
                    <strong>{form.title}</strong>
                  </div>
                  <div className="review-row">
                    <span>Category &amp; location</span>
                    <strong>
                      {form.propertyType} · Barangay {form.barangay}, Panabo City
                    </strong>
                  </div>
                  <div className="review-row">
                    <span>Asking price &amp; lot area</span>
                    <strong>
                      {money(Number(form.price) || 0)} ·{" "}
                      {(Number(form.area) || 0).toLocaleString()} sqm
                    </strong>
                  </div>
                  <div className="review-row">
                    <span>Ownership / authority</span>
                    <strong>{OWNERSHIP_CAPACITY_LABELS[form.ownershipCapacity]}</strong>
                  </div>
                  <div className="review-row">
                    <span>Sample documents attached</span>
                    <strong>
                      {attachedCount} of 4{" "}
                      {attachedCount < 4
                        ? "(incomplete — publication will remain blocked until all 4 are submitted and reviewed)"
                        : "(awaiting reviewer inspection)"}
                    </strong>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <DocumentDisclaimer compact showOfficialHelp={false} />
                  </div>
                </div>
              )}

              <div
                style={{
                  marginTop: 22,
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                {step > 1 ? (
                  <button
                    type="button"
                    className="button button-ghost"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    <ArrowLeft size={15} /> Back
                  </button>
                ) : (
                  <span />
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={handleNextStep}
                  >
                    Continue <ArrowRight size={15} />
                  </button>
                ) : (
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="button button-ghost"
                      disabled={submitting}
                      onClick={() => void handleSubmitListing(false)}
                    >
                      Save as Private Draft
                    </button>
                    <button
                      type="button"
                      className="button button-primary"
                      disabled={submitting}
                      onClick={() => void handleSubmitListing(true)}
                    >
                      {submitting ? "Submitting…" : "Submit for Review"}{" "}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {tab === "inquiries" && (
          <section>
            <div className="section-heading">
              <div>
                <div className="eyebrow">Direct Buyer Inquiries</div>
                <h2 className="display">Incoming messages</h2>
              </div>
              <p className="muted">
                Reply directly to prospective buyers. YuTara does not negotiate
                prices or collect buyer payments.
              </p>
            </div>
            {inquiries.length === 0 ? (
              <div className="table-wrap empty-dashboard">
                <MessageCircle size={24} />
                <p className="muted">No incoming buyer inquiries yet.</p>
              </div>
            ) : (
              <div className="inquiry-list">
                {inquiries.map((inquiry) => (
                  <div className="inquiry-item" key={inquiry.id}>
                    <div className="inquiry-meta">
                      <strong>{inquiry.propertyTitle}</strong>
                      <span>
                        From {inquiry.buyerName} ({inquiry.buyerEmail})
                      </span>
                      <span className="inquiry-date">
                        {new Date(inquiry.createdAt).toLocaleDateString("en-PH")}
                      </span>
                    </div>
                    <p>{inquiry.message}</p>
                    {inquiry.reply ? (
                      <p className="muted" style={{ fontSize: "0.85rem" }}>
                        <strong>Your reply:</strong> {inquiry.reply}
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: 8 }}>
                        <textarea
                          className="form-input form-textarea"
                          rows={2}
                          placeholder="Write a direct reply to the buyer…"
                          value={replies[inquiry.id] ?? ""}
                          onChange={(e) =>
                            setReplies((prev) => ({
                              ...prev,
                              [inquiry.id]: e.target.value,
                            }))
                          }
                        />
                        <button
                          type="button"
                          className="button button-primary"
                          style={{ justifySelf: "start" }}
                          disabled={!(replies[inquiry.id] ?? "").trim()}
                          onClick={() => void handleReply(inquiry.id)}
                        >
                          <Send size={14} /> Send reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {manageListing && (
        <Modal
          title={`Manage Listing #${manageListing.id}`}
          onClose={() => setManageListing(null)}
        >
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <StatusBadge status={manageListing.workflowStatus ?? "PENDING_REVIEW"} />
              <span className="muted" style={{ fontSize: "0.8rem" }}>
                Version {manageListing.version ?? 1}
              </span>
            </div>

            {manageListing.workflowStatus === "PUBLISHED" && (
              <div className="yt-correction-banner">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>
                  Editing material details (title, price, lot area, description)
                  or replacing a document invalidates current publication
                  approval and returns this listing to <strong>Pending Review</strong>.
                </span>
              </div>
            )}

            {manageError && (
              <p className="form-error" role="alert">
                {manageError}
              </p>
            )}
            {manageNotice && (
              <p className="status-message" role="status">
                {manageNotice}
              </p>
            )}

            <div className="form-grid">
              <label style={{ gridColumn: "1 / -1" }}>
                Title
                <input
                  className="form-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </label>
              <label>
                Asking price (PHP)
                <input
                  className="form-input"
                  type="number"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                />
              </label>
              <label>
                Lot area (sqm)
                <input
                  className="form-input"
                  type="number"
                  value={editArea}
                  onChange={(e) => setEditArea(e.target.value)}
                />
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                Description
                <textarea
                  className="form-input form-textarea"
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </label>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="button button-primary"
                disabled={manageBusy}
                onClick={() => void handleSaveMaterialEdit(true)}
              >
                {manageBusy ? "Saving…" : "Save & Resubmit for Review"}
              </button>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid var(--border-color)", margin: "4px 0" }} />

            <div>
              <h4 style={{ margin: "0 0 8px" }}>Document Checklist (Sample Placeholders Only)</h4>
              <ReviewChecklist documents={manageListing.documents ?? []} />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                {REQUIRED_DOCUMENT_SPECS.map((spec) => (
                  <button
                    key={spec.key}
                    type="button"
                    className="button button-ghost"
                    disabled={manageBusy}
                    onClick={() =>
                      void handleAttachSampleDoc(spec.key, spec.demoSampleName)
                    }
                  >
                    <Upload size={13} /> Upload sample {spec.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

async function resizeImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
  return new Promise<string>((resolve) => {
    const image = new window.Image();
    image.onload = () => {
      const max = 800;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.65));
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}
