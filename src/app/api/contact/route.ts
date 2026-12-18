import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { readSandboxDb, writeSandboxDb } from "@/lib/server/sandbox-db";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`contact:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many messages submitted. Please wait a moment." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: { name?: unknown; email?: unknown; subject?: unknown; message?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || !email.includes("@") || subject.length < 3 || message.length < 10) {
    return NextResponse.json(
      { error: "Complete all required fields with valid contact details and message." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = readSandboxDb();
  const id = `MSG-${Date.now()}`;
  db.contactSubmissions.unshift({
    id,
    name: name.slice(0, 80),
    email: email.slice(0, 120),
    subject: subject.slice(0, 120),
    message: message.slice(0, 1500),
    createdAt: new Date().toISOString(),
  });
  writeSandboxDb(db);

  return NextResponse.json(
    {
      id,
      message:
        "Message recorded in the isolated Demo sandbox. No external email was sent.",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
