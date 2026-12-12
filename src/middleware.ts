import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isValidSession, safeNext } from "@/lib/auth";

/**
 * Locks the whole site. Everything is refused unless the visitor holds a valid session cookie, except the
 * sign-in page and the two calls it needs. That includes pages, /api, /_next (the app's own scripts),
 * and the files in public/ (voice clips, music, 3D model), because middleware runs before any of them is served.
 */
const OPEN = new Set(["/login", "/api/login", "/api/logout"]);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (OPEN.has(pathname)) return NextResponse.next();

  if (await isValidSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  // not signed in: pages go to the sign-in page, everything else (media, API, scripts) simply gets a 401
  const wantsPage = (request.method === "GET" || request.method === "HEAD") && !pathname.startsWith("/api/") && !pathname.startsWith("/_next/") && !/\.[a-z0-9]{2,5}$/i.test(pathname);
  if (wantsPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const next = safeNext(pathname + search);
    if (next !== "/") url.searchParams.set("next", next);
    const redirect = NextResponse.redirect(url, 307);
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }
  return new NextResponse(JSON.stringify({ error: "Sign in required." }), {
    status: 401,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export const config = { matcher: "/:path*" };
