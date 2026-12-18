"use client";

import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  FileQuestion,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  DOCUMENT_STATUS_LABELS,
  LISTING_WORKFLOW_LABELS,
  type DocumentReviewStatus,
  type ListingWorkflowStatus,
} from "@/lib/listing-workflow";

type StatusKind = ListingWorkflowStatus | DocumentReviewStatus;

const TONE_MAP: Record<StatusKind, "green" | "amber" | "red" | "gray" | "blue"> = {
  DRAFT: "gray",
  SUBMITTED: "blue",
  PENDING_REVIEW: "amber",
  NEEDS_REVIEW: "amber",
  UNDER_REVIEW: "blue",
  NEEDS_CORRECTION: "amber",
  APPROVED_FOR_PUBLICATION: "green",
  PUBLISHED: "green",
  REVIEWED: "green",
  SUSPENDED: "red",
  REJECTED: "red",
  ARCHIVED: "gray",
  NOT_SUBMITTED: "red",
};

function statusLabel(status: StatusKind): string {
  if (status in LISTING_WORKFLOW_LABELS) {
    return LISTING_WORKFLOW_LABELS[status as ListingWorkflowStatus];
  }
  if (status in DOCUMENT_STATUS_LABELS) {
    return DOCUMENT_STATUS_LABELS[status as DocumentReviewStatus];
  }
  return status.replaceAll("_", " ");
}

function StatusIcon({ status }: { status: StatusKind }) {
  switch (status) {
    case "PUBLISHED":
    case "APPROVED_FOR_PUBLICATION":
    case "REVIEWED":
      return <CheckCircle2 size={13} aria-hidden="true" />;
    case "SUSPENDED":
    case "REJECTED":
      return <XCircle size={13} aria-hidden="true" />;
    case "NOT_SUBMITTED":
      return <FileQuestion size={13} aria-hidden="true" />;
    case "NEEDS_CORRECTION":
      return <AlertTriangle size={13} aria-hidden="true" />;
    case "DRAFT":
      return <FileEdit size={13} aria-hidden="true" />;
    case "ARCHIVED":
      return <Archive size={13} aria-hidden="true" />;
    case "UNDER_REVIEW":
    case "SUBMITTED":
    case "PENDING_REVIEW":
    case "NEEDS_REVIEW":
      return <Clock size={13} aria-hidden="true" />;
    default:
      return <ShieldAlert size={13} aria-hidden="true" />;
  }
}

export function StatusBadge({
  status,
  prefix,
  customLabel,
}: {
  status: StatusKind;
  prefix?: string;
  customLabel?: string;
}) {
  const tone = TONE_MAP[status] ?? "gray";
  const label = customLabel ?? statusLabel(status);
  return (
    <span className={`yt-status-pill yt-status-${tone}`}>
      <StatusIcon status={status} />
      <span>{prefix ? `${prefix}: ${label}` : label}</span>
    </span>
  );
}
