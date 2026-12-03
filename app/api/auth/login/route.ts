import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const SESSION_COOKIE = "dashboard_session";
const SESSION_DURATION = 8 * 60 * 60;

export async function POST(request: Request) {
  const expectedPassword = process.env.DASHBOARD_PASSWORD;
  if (!expectedPassword) {
    return NextResponse.json({ error: "Dashboard password is not configured." }, { status: 500 });
  }

  let submittedPassword: unknown;
  try {
    const body = await request.json();
    submittedPassword = body?.password;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof submittedPassword !== "string") {
    return NextResponse.json({ error: "Enter the dashboard password." }, { status: 400 });
  }

  const submitted = Buffer.from(submittedPassword);
  const expected = Buffer.from(expectedPassword);
  const isValid =
    submitted.length === expected.length && timingSafeEqual(submitted, expected);

  if (!isValid) {
    return NextResponse.json({ error: "That password is incorrect." }, { status: 401 });
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const payload = `dashboard:${expiresAt}`;
  const signature = createHmac("sha256", expectedPassword).update(payload).digest("base64url");
  const response = NextResponse.json({ success: true });

  response.cookies.set(SESSION_COOKIE, `${expiresAt}.${signature}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DURATION,
    path: "/",
  });
  return response;
}
