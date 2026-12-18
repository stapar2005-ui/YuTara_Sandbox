import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, isAdminRole } from "@/lib/server/session";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";
import { resetSandboxDb } from "@/lib/server/sandbox-db";

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "Administrator role required." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const flags = getServerFeatureFlags();
  if (!flags.demoMode) {
    return NextResponse.json(
      { error: "Sandbox reset is disabled outside Demo mode." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  resetSandboxDb();
  return NextResponse.json(
    { ok: true, message: "Isolated demo sandbox data reset to initial fixtures." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
