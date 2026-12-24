// proxy.ts
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";
import { safeInternalRedirectPath } from "@/lib/authz/errors";

const PROTECTED_PREFIXES = ["/dashboard", "/learn", "/teacher", "/settings", "/admin"] as const;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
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
  if (isProtectedPath(pathname) && !isLoggedIn) {
    const loginUrl = new URL("/login", req.url);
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
