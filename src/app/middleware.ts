/**
 * Next.js Middleware for Authentication
 *
 * Protects routes requiring authentication by validating WorkOS session.
 * Redirects unauthenticated users to login page.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Routes that require authentication
 */
const PROTECTED_ROUTES = ["/dashboard", "/agents", "/conversations", "/settings"];

/**
 * Routes that should redirect to dashboard if already authenticated
 */
const AUTH_ROUTES = ["/login", "/signup", "/auth"];

/**
 * Check if request path matches protected routes
 */
function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
}

/**
 * Check if request path matches auth routes
 */
function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname.startsWith(route));
}

/**
 * Get WorkOS session from cookies
 * Returns session data or null if not authenticated
 */
function getSession(request: NextRequest): {
  userId: string;
  organizationId: string;
} | null {
  // Get session cookie
  const sessionCookie = request.cookies.get("workos-session");

  if (!sessionCookie) {
    return null;
  }

  try {
    // Parse session cookie (you'll need to implement proper JWT/session parsing)
    // For now, this is a placeholder
    const sessionData = JSON.parse(sessionCookie.value);

    if (sessionData.userId && sessionData.organizationId) {
      return {
        userId: sessionData.userId,
        organizationId: sessionData.organizationId,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Middleware function
 * Runs on every request to check authentication
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Get session from cookies
  const session = getSession(request);
  const isAuthenticated = !!session;

  // Protect dashboard and related routes
  if (isProtectedRoute(pathname)) {
    if (!isAuthenticated) {
      // Redirect to login with return URL
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Add session data to request headers for server components
    const response = NextResponse.next();
    if (session) {
      response.headers.set("x-user-id", session.userId);
      response.headers.set("x-organization-id", session.organizationId);
    }
    return response;
  }

  // Redirect authenticated users away from auth pages
  if (isAuthRoute(pathname) && isAuthenticated) {
    // Get redirect URL from query params or default to dashboard
    const redirectUrl = request.nextUrl.searchParams.get("redirect") || "/dashboard";
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  // Allow request to proceed
  return NextResponse.next();
}

/**
 * Middleware configuration
 * Specify which routes this middleware should run on
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    "/((?!_next/static|_next/image|favicon.ico|public).*)",
  ],
};
