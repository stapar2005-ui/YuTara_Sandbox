import { NextRequest, NextResponse } from "next/server";
import {
  getSessionFromRequest,
  isAdminRole,
  isAuthorizedReviewerRole,
} from "@/lib/server/session";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";
import { readSandboxDb } from "@/lib/server/sandbox-db";
import {
  PROGRESS_COMPLETION_DISCLAIMER,
  PROGRESS_STAGE_ORDER,
} from "@/lib/listing-workflow";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const flags = getServerFeatureFlags();
  const email = session.email.toLowerCase();

  const records =
    isAuthorizedReviewerRole(session.role) || isAdminRole(session.role)
      ? db.progressRecords
      : db.progressRecords.filter(
          (r) =>
            r.buyerEmail.toLowerCase() === email ||
            r.sellerEmail.toLowerCase() === email,
        );

  return NextResponse.json(
    {
      records,
      stageOrder: PROGRESS_STAGE_ORDER,
      productionReviewerEnabled: flags.productionReviewerEnabled,
      liveBrokerReferralEnabled: flags.liveBrokerReferralEnabled,
      completionDisclaimer: PROGRESS_COMPLETION_DISCLAIMER,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
