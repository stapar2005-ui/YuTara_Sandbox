/**
 * Progress Tracking helpers (5-stage non-escrow workflow).
 * Replaces the legacy 13-stage escrow/commission pipeline.
 *
 * Zero percentage commissions, zero escrow holds, zero payment settlement.
 */

import {
  getProgressStageLabel,
  PROGRESS_COMPLETION_DISCLAIMER,
  PROGRESS_STAGE_ORDER,
  type ProgressStage,
} from "./listing-workflow";

export {
  getProgressStageLabel,
  PROGRESS_COMPLETION_DISCLAIMER,
  PROGRESS_STAGE_ORDER,
  type ProgressStage,
};

export const STAGE_ORDER: ProgressStage[] = [...PROGRESS_STAGE_ORDER];

export function stageIndex(stage: ProgressStage): number {
  const idx = STAGE_ORDER.indexOf(stage);
  return idx < 0 ? 0 : idx;
}

export function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
