import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, isAdminRole } from "@/lib/server/session";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import {
  readSandboxDb,
  writeSandboxDb,
  type ServerInquiryRecord,
  type ServerProgressRecord,
} from "@/lib/server/sandbox-db";
import { isListingPubliclyVisible } from "@/lib/listing-workflow";
import { getServerFeatureFlags } from "@/lib/server/feature-flags";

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
  const inquiries = isAdminRole(session.role)
    ? db.inquiries
    : db.inquiries.filter(
        (inq) =>
          inq.buyerEmail.toLowerCase() === email ||
          inq.sellerEmail.toLowerCase() === email,
      );

  return NextResponse.json(
    { inquiries },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Sign in to contact the seller." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`inquiry:${session.email}:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many inquiry requests. Please wait a moment." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { propertyId?: unknown; message?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const propertyId = Number(body.propertyId);
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!Number.isInteger(propertyId) || propertyId <= 0) {
    return NextResponse.json(
      { error: "Select a valid property listing." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (message.length < 5 || message.length > 1500) {
    return NextResponse.json(
      { error: "Enter a message between 5 and 1,500 characters." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const listing = db.listings.find((item) => item.id === propertyId);
  if (!listing || !isListingPubliclyVisible(listing)) {
    return NextResponse.json(
      { error: "This listing is not currently published or available for inquiries." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (listing.sellerEmail.toLowerCase() === session.email.toLowerCase()) {
    return NextResponse.json(
      { error: "You cannot send a buyer inquiry on your own listing." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const now = new Date().toISOString();
  const inquiry: ServerInquiryRecord = {
    id: `INQ-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    propertyId: listing.id,
    propertyTitle: listing.title,
    buyerEmail: session.email,
    buyerName: session.name,
    sellerEmail: listing.sellerEmail,
    sellerName: listing.seller,
    message,
    status: "NEW",
    createdAt: now,
    updatedAt: now,
  };
  db.inquiries.unshift(inquiry);

  // Create or reuse a 5-stage progress tracker entry (no money collected!)
  let progress = db.progressRecords.find(
    (p) =>
      p.propertyId === listing.id &&
      p.buyerEmail.toLowerCase() === session.email.toLowerCase() &&
      p.stage !== "CANCELLED",
  );
  if (!progress) {
    const flags = getServerFeatureFlags();
    progress = {
      id: `YTR-PRG-${String(Date.now()).slice(-6)}`,
      propertyId: listing.id,
      propertyTitle: listing.title,
      barangay: listing.barangay,
      city: listing.city,
      image: listing.image,
      askingPrice: listing.price,
      buyerEmail: session.email,
      buyerName: session.name,
      sellerEmail: listing.sellerEmail,
      sellerName: listing.seller,
      stage: "INQUIRY_RECEIVED",
      brokerReferralAvailable: flags.liveBrokerReferralEnabled,
      events: [
        {
          id: `PEVT-${Date.now()}`,
          at: now,
          actorEmail: session.email,
          actorRole: session.role,
          stage: "INQUIRY_RECEIVED",
          note: "Buyer sent an inquiry expressing interest. Non-binding — no payment or reservation contract created.",
        },
      ],
      createdAt: now,
      updatedAt: now,
    } satisfies ServerProgressRecord;
    db.progressRecords.unshift(progress);
  }

  writeSandboxDb(db);

  return NextResponse.json(
    {
      inquiry,
      progressId: progress.id,
      message:
        "Inquiry sent to the seller. This communicates interest only and is not a binding sale, reservation contract, or payment.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
