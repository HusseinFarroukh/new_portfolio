import { NextRequest, NextResponse } from "next/server";

// Protects the dashboard and every write to /api/images with one password.
export function middleware(req: NextRequest) {
  const isPublicRead = req.nextUrl.pathname.startsWith("/api/images") && req.method === "GET";
  if (isPublicRead) return NextResponse.next();
  const auth = req.headers.get("authorization") ?? "";
  const [scheme, encoded] = auth.split(" ");
  const password = scheme === "Basic" && encoded ? atob(encoded).split(":").slice(1).join(":") : "";
  if (password && password === process.env.DASHBOARD_PASSWORD) return NextResponse.next();
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Dashboard"' },
  });
}
export const config = { matcher: ["/dashboard/:path*", "/api/images/:path*"] };
