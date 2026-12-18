import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, isAdminRole } from "@/lib/server/session";
import {
  readSandboxDb,
  writeSandboxDb,
  type ServerSiteVisitRecord,
} from "@/lib/server/sandbox-db";
import { isListingPubliclyVisible } from "@/lib/listing-workflow";

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const email = session.email.toLowerCase();
  const visits = isAdminRole(session.role)
    ? db.siteVisits
    : db.siteVisits.filter(
        (v) =>
          v.buyerEmail.toLowerCase() === email ||
          v.sellerEmail.toLowerCase() === email,
      );

  return NextResponse.json(
    { siteVisits: visits },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in to request a property site visit." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { propertyId?: unknown; preferredDate?: unknown; message?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const propertyId = Number(body.propertyId);
  const preferredDate =
    typeof body.preferredDate === "string" ? body.preferredDate.trim().slice(0, 40) : undefined;
  const message =
    typeof body.message === "string" && body.message.trim().length >= 3
      ? body.message.trim().slice(0, 1000)
      : "Requesting a non-binding site visit for this Panabo City listing.";

  const db = readSandboxDb();
  const listing = db.listings.find((item) => item.id === propertyId);
  if (!listing || !isListingPubliclyVisible(listing)) {
    return NextResponse.json(
      { error: "This listing is not currently published." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (listing.sellerEmail.toLowerCase() === session.email.toLowerCase()) {
    return NextResponse.json(
      { error: "You cannot request a site visit on your own listing." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const existing = db.siteVisits.find(
    (v) =>
      v.propertyId === listing.id &&
      v.buyerEmail.toLowerCase() === session.email.toLowerCase() &&
      v.status === "PENDING",
  );
  if (existing) {
    return NextResponse.json(
      {
        siteVisit: existing,
        message: "You already have a pending site-visit request for this listing.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const now = new Date().toISOString();
  const visit: ServerSiteVisitRecord = {
    id: `YT-VIS-${String(Date.now()).slice(-6)}`,
    propertyId: listing.id,
    propertyTitle: listing.title,
    buyerEmail: session.email,
    buyerName: session.name,
    sellerEmail: listing.sellerEmail,
    sellerName: listing.seller,
    preferredDate,
    message,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
  };

  db.siteVisits.unshift(visit);
  writeSandboxDb(db);

  return NextResponse.json(
    {
      siteVisit: visit,
      message:
        "Site-visit request sent. Appointments communicate interest only and do not create a binding sale, reservation contract, or payment.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
