// proxy.ts
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { safeInternalRedirectPath } from "@/lib/authz/errors";
import { GUEST_COOKIE } from "@/lib/guest/cookie-name";

const PROTECTED_PREFIXES = ["/dashboard", "/learn", "/teacher", "/settings", "/admin"] as const;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/** Mode coba dimulai di sini, jadi siapa pun boleh membukanya. */
const TRY_ENTRY = "/learn/start";
/** Boleh dibuka tamu. Isi cookie dan pemilik datanya tetap diperiksa di halaman dan rute API. */
const GUEST_PATHS = /^\/(settings|learn)(\/|$)/;
/** Tautan belajar yang dibuka tanpa akun masuk ke mode coba, bukan ke halaman login. */
const TRY_LINKS = /^\/learn(\/(new|library)|\/subjects\/[^/]+)?$/;
const ACCOUNT_ONLY = /^\/learn\/classes\/./;

function isOpenToGuest(pathname: string, hasGuestCookie: boolean): boolean {
  if (pathname === TRY_ENTRY) return true;
  return hasGuestCookie && GUEST_PATHS.test(pathname) && !ACCOUNT_ONLY.test(pathname);
}

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { pathname, search } = req.nextUrl;
  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");

  // Redirect logged-in users away from auth pages to /learn (or validated internal ?next=).
  if (isAuthPage && isLoggedIn) {
    const target = safeInternalRedirectPath(req.nextUrl.searchParams.get("next"), "/learn");
    return NextResponse.redirect(new URL(target, req.url));
  }

  // Protect authenticated EduHub & classic dashboard routes.
  if (isProtectedPath(pathname) && !isLoggedIn && !isOpenToGuest(pathname, req.cookies.has(GUEST_COOKIE))) {
    const loginUrl = new URL(TRY_LINKS.test(pathname) ? TRY_ENTRY : "/login", req.url);
    const nextPath = safeInternalRedirectPath(`${pathname}${search}`, "");
    if (nextPath) {
      loginUrl.searchParams.set("next", nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/learn",
    "/learn/:path*",
    "/teacher",
    "/teacher/:path*",
    "/settings",
    "/settings/:path*",
    "/admin",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
