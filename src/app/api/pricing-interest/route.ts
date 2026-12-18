import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { getSessionFromRequest, isAdminRole } from "@/lib/server/session";
import {
  readSandboxDb,
  writeSandboxDb,
  type PricingInterestRecord,
} from "@/lib/server/sandbox-db";
import { PROPOSED_PRICING_PLANS, type ProposedPlanId } from "@/lib/site-config";

const VALID_PLANS = new Set<ProposedPlanId>(["basic", "featured", "broker_software"]);
const VALID_ROLES = new Set(["BUYER", "SELLER", "BROKER", "EVALUATOR"]);
const VALID_WTP = new Set(["YES_AT_PROPOSED", "YES_IF_LOWER", "UNDECIDED", "NO"]);

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  const db = readSandboxDb();

  // Only expose anonymized aggregate count publicly; full list to Admin only
  if (session && isAdminRole(session.role)) {
    return NextResponse.json(
      {
        plans: PROPOSED_PRICING_PLANS,
        responses: db.pricingInterest,
        totalResponses: db.pricingInterest.length,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      plans: PROPOSED_PRICING_PLANS,
      totalResponses: db.pricingInterest.length,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`pricing-interest:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: {
    planId?: unknown;
    roleType?: unknown;
    willingnessToPay?: unknown;
    note?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const planId = typeof body.planId === "string" ? (body.planId as ProposedPlanId) : null;
  const roleType = typeof body.roleType === "string" ? body.roleType : "SELLER";
  const willingnessToPay =
    typeof body.willingnessToPay === "string" ? body.willingnessToPay : "UNDECIDED";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : undefined;

  if (!planId || !VALID_PLANS.has(planId)) {
    return NextResponse.json(
      { error: "Choose one of the proposed pricing options." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!VALID_ROLES.has(roleType) || !VALID_WTP.has(willingnessToPay)) {
    return NextResponse.json(
      { error: "Select valid willingness-to-pay feedback options." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const session = getSessionFromRequest(req);
  const db = readSandboxDb();
  const entry: PricingInterestRecord = {
    id: `WTP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    planId,
    roleType: roleType as PricingInterestRecord["roleType"],
    willingnessToPay: willingnessToPay as PricingInterestRecord["willingnessToPay"],
    note: note || undefined,
    submittedByEmail: session?.email,
    createdAt: new Date().toISOString(),
  };

  db.pricingInterest.unshift(entry);
  writeSandboxDb(db);

  return NextResponse.json(
    {
      recorded: true,
      id: entry.id,
      chargedAmountPhp: 0,
      message:
        "Thank you. Your non-binding willingness-to-pay feedback was logged in the Demo sandbox. No payment was collected or scheduled.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
