import { NextResponse } from "next/server";

export const runtime = "nodejs";

const RECIPIENT_EMAIL = "husseinfarroukh4@gmail.com";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_REQUEST_SIZE_BYTES = 12_000;

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost?.split(",")[0].trim() || request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ||
    requestUrl.protocol.slice(0, -1);
  if (!origin || !host || origin !== `${protocol}://${host}`) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_SIZE_BYTES) {
    return NextResponse.json({ error: "The message is too large." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid contact form submission." }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid contact form submission." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const website = typeof body.website === "string" ? body.website.trim() : "";

  if (website) {
    return NextResponse.json({ error: "Invalid contact form submission." }, { status: 400 });
  }
  if (!name || name.length > 80 || !EMAIL_PATTERN.test(email) || email.length > 254 ||
      !message || message.length > 5000) {
    return NextResponse.json({ error: "Enter a valid name, email, and message." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !fromEmail) {
    console.error("Contact form requires RESEND_API_KEY and RESEND_FROM_EMAIL.");
    return NextResponse.json(
      { error: "The contact form is not configured yet. Please email Hussein directly." },
      { status: 503 },
    );
  }

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [RECIPIENT_EMAIL],
        reply_to: email,
        subject: "New message from your portfolio",
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
    });
  } catch (error) {
    console.error("Could not reach the email delivery service.", error);
    return NextResponse.json(
      { error: "Could not send your message right now. Please try again or email me directly." },
      { status: 502 },
    );
  }

  if (!response.ok) {
    console.error("Email delivery service rejected the contact message.", response.status);
    return NextResponse.json(
      { error: "Could not send your message right now. Please try again or email me directly." },
      { status: 502 },
    );
  }

  return NextResponse.json({ success: true });
}
