import { NextResponse } from "next/server";
import {
  getReviewerDecisionLabel,
  getServerFeatureFlags,
} from "@/lib/server/feature-flags";
import {
  CORE_SERVICES,
  PROPOSED_PRICING_PLANS,
  SITE_CONTACT,
  SITE_IDENTITY,
} from "@/lib/site-config";
import { PANABO_BARANGAYS } from "@/lib/yutara-config";

export async function GET() {
  const flags = getServerFeatureFlags();
  return NextResponse.json(
    {
      flags: {
        demoMode: flags.demoMode,
        pilotMode: flags.pilotMode,
        realIdCaptureEnabled: flags.realIdCaptureEnabled,
        biometricCaptureEnabled: flags.biometricCaptureEnabled,
        productionReviewerEnabled: flags.productionReviewerEnabled,
        livePaymentsEnabled: flags.livePaymentsEnabled,
        liveBrokerReferralEnabled: flags.liveBrokerReferralEnabled,
      },
      reviewerDecisionLabel: getReviewerDecisionLabel(flags),
      identity: SITE_IDENTITY,
      contact: SITE_CONTACT,
      services: CORE_SERVICES,
      pricingExperiment: PROPOSED_PRICING_PLANS,
      barangayCount: PANABO_BARANGAYS.length,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
