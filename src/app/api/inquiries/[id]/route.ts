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
  const index = db.inquiries.findIndex((item) => item.id === id);
  if (index < 0) {
    return NextResponse.json(
      { error: "Inquiry not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const inquiry = db.inquiries[index];
  const email = session.email.toLowerCase();
  const isSeller = inquiry.sellerEmail.toLowerCase() === email;
  const isBuyer = inquiry.buyerEmail.toLowerCase() === email;

  if (!isSeller && !isBuyer) {
    return NextResponse.json(
      { error: "You cannot modify another user's inquiry." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { reply?: unknown; status?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const now = new Date().toISOString();
  if (body.status === "CANCELLED" && isBuyer) {
    db.inquiries[index] = {
      ...inquiry,
      status: "CANCELLED",
      updatedAt: now,
    };
    writeSandboxDb(db);
    return NextResponse.json(
      { inquiry: db.inquiries[index] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (typeof body.reply === "string") {
    if (!isSeller) {
      return NextResponse.json(
        { error: "Only the listing seller can post a reply." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    const replyText = body.reply.trim();
    if (replyText.length < 2 || replyText.length > 1500) {
      return NextResponse.json(
        { error: "Reply must be between 2 and 1,500 characters." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    db.inquiries[index] = {
      ...inquiry,
      reply: replyText,
      status: "REPLIED",
      updatedAt: now,
    };
    writeSandboxDb(db);
    return NextResponse.json(
      { inquiry: db.inquiries[index] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { error: "No valid update fields supplied." },
    { status: 400, headers: { "Cache-Control": "no-store" } },
  );
}
