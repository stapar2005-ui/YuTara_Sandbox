import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/server/session";
import { readSandboxDb, writeSandboxDb } from "@/lib/server/sandbox-db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id } = await context.params;
  const db = readSandboxDb();
  const index = db.siteVisits.findIndex((item) => item.id === id);
  if (index < 0) {
    return NextResponse.json(
      { error: "Site-visit request not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const visit = db.siteVisits[index];
  const email = session.email.toLowerCase();
  const isBuyer = visit.buyerEmail.toLowerCase() === email;
  const isSeller = visit.sellerEmail.toLowerCase() === email;

  if (!isBuyer && !isSeller) {
    return NextResponse.json(
      { error: "You cannot modify another user's site-visit request." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { status?: unknown; responseNote?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const status = typeof body.status === "string" ? body.status : "";
  const responseNote =
    typeof body.responseNote === "string" ? body.responseNote.trim().slice(0, 400) : undefined;
  const now = new Date().toISOString();

  if (status === "CANCELLED" && (isBuyer || isSeller)) {
    db.siteVisits[index] = { ...visit, status: "CANCELLED", responseNote, updatedAt: now };
    writeSandboxDb(db);
    return NextResponse.json(
      { siteVisit: db.siteVisits[index] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if ((status === "CONFIRMED" || status === "DECLINED") && isSeller) {
    db.siteVisits[index] = {
      ...visit,
      status: status as "CONFIRMED" | "DECLINED",
      responseNote,
      updatedAt: now,
    };
    writeSandboxDb(db);
    return NextResponse.json(
      { siteVisit: db.siteVisits[index] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { error: "Unauthorized or invalid site-visit status transition." },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}
