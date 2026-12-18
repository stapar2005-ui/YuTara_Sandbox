import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, clearSessionCookie } from "@/lib/server/session";
import { readSandboxDb, sanitizeUserForClient } from "@/lib/server/sandbox-db";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const userRecord = db.users.find(
    (u) => u.email.toLowerCase() === session.email.toLowerCase(),
  );
  if (!userRecord || userRecord.status !== "ACTIVE") {
    const res = NextResponse.json(
      { user: null },
      { headers: { "Cache-Control": "no-store" } },
    );
    clearSessionCookie(res);
    return res;
  }

  return NextResponse.json(
    { user: sanitizeUserForClient(userRecord) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
