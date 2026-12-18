/**
 * Authoritative server-side feature flags and release gates.
 *
 * All sensitive, regulated, or production-only capabilities default to FALSE.
 * Client switches alone cannot override these server-side checks.
 */

export interface ServerFeatureFlags {
  demoMode: boolean;
  pilotMode: boolean;
  realIdCaptureEnabled: boolean;
  biometricCaptureEnabled: boolean;
  productionReviewerEnabled: boolean;
  livePaymentsEnabled: boolean;
  liveBrokerReferralEnabled: boolean;
  productionReviewerGates: {
    flagEnabled: boolean;
    partnerAgreementSigned: boolean;
    prcCredentialsVerified: boolean;
    legalReviewApproved: boolean;
    reviewScopeApproved: boolean;
  };
}

function envBool(name: string, defaultValue = false): boolean {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return defaultValue;
  return raw.toLowerCase() === "true";
}

export function getServerFeatureFlags(): ServerFeatureFlags {
  const demoMode = process.env.DEMO_MODE !== "false";
  const pilotMode = !demoMode && envBool("ENABLE_PILOT_MODE", false);

  const productionReviewerGates = {
    flagEnabled: envBool("ENABLE_PRODUCTION_REVIEWER", false),
    partnerAgreementSigned: envBool("PARTNER_AGREEMENT_SIGNED", false),
    prcCredentialsVerified: envBool("PRC_CREDENTIALS_VERIFIED", false),
    legalReviewApproved: envBool("LEGAL_REVIEW_APPROVED", false),
    reviewScopeApproved: envBool("REVIEW_SCOPE_APPROVED", false),
  };

  // Production reviewer capability stays disabled unless ALL readiness gates are confirmed
  const productionReviewerEnabled =
    !demoMode &&
    productionReviewerGates.flagEnabled &&
    productionReviewerGates.partnerAgreementSigned &&
    productionReviewerGates.prcCredentialsVerified &&
    productionReviewerGates.legalReviewApproved &&
    productionReviewerGates.reviewScopeApproved;

  // Never enable real ID or biometric capture while in Demo mode
  const realIdCaptureEnabled =
    !demoMode && pilotMode && envBool("ENABLE_REAL_ID_CAPTURE", false);
  const biometricCaptureEnabled =
    !demoMode && pilotMode && envBool("ENABLE_BIOMETRIC_CAPTURE", false);

  // Real payments and live brokerage referrals remain disabled by default
  const livePaymentsEnabled =
    !demoMode && pilotMode && envBool("ENABLE_LIVE_PAYMENTS", false);
  const liveBrokerReferralEnabled =
    !demoMode &&
    productionReviewerEnabled &&
    envBool("ENABLE_LIVE_BROKER_REFERRAL", false);

  return {
    demoMode,
    pilotMode,
    realIdCaptureEnabled,
    biometricCaptureEnabled,
    productionReviewerEnabled,
    livePaymentsEnabled,
    liveBrokerReferralEnabled,
    productionReviewerGates,
  };
}

export function getReviewerDecisionLabel(flags = getServerFeatureFlags()): string {
  return flags.productionReviewerEnabled
    ? "Documents reviewed by partner broker"
    : "Demo document review";
}
