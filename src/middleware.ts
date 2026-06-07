import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { AUTH_COOKIE_NAME, isTokenValid } from "@/lib/auth";

const PROTECTED_PATHS = ["/chat"];
const AUTH_PATHS = ["/login", "/register"];

export function middleware(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const isAuthenticated = isTokenValid(token);
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const destination = isAuthenticated ? "/chat" : "/login";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  if (PROTECTED_PATHS.some((path) => pathname.startsWith(path))) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url);

      if (pathname !== "/login") {
        loginUrl.searchParams.set("redirect", pathname);
      }

      return NextResponse.redirect(loginUrl);
    }
  }

  if (AUTH_PATHS.includes(pathname) && isAuthenticated) {
    const redirectTo =
      request.nextUrl.searchParams.get("redirect") ?? "/chat";
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/chat/:path*"],
};
