import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "dashboard_session";
const SESSION_DURATION = 8 * 60 * 60;

async function hasValidSession(token: string | undefined) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password || !token) return false;

  const [expiresAt, signature] = token.split(".");
  const expiry = Number(expiresAt);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiry) || expiry <= now || expiry > now + SESSION_DURATION) {
    return false;
  }

  try {
    const encoded = signature.replace(/-/g, "+").replace(/_/g, "/");
    const padded = encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=");
    const signatureBytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    return await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      new TextEncoder().encode(`dashboard:${expiresAt}`),
    );
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const isPublicImageRead =
    request.nextUrl.pathname.startsWith("/api/images") &&
    (request.method === "GET" || request.method === "HEAD");
  if (isPublicImageRead) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await hasValidSession(token)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.json({ error: "Authentication required" }, { status: 401 });
}

export const config = { matcher: ["/dashboard/:path*", "/api/images/:path*"] };
