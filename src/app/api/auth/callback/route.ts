/**
 * API Route: GET /api/auth/callback
 *
 * Handles OAuth callback from WorkOS.
 * Exchanges authorization code for session and sets session cookie.
 */

import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForSession, SESSION_CONFIG } from "@/lib/workos";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  try {
    // Get code from query parameters (OAuth standard)
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get("code");
    const state = searchParams.get("state");

    if (!code) {
      return NextResponse.json(
        { error: "Missing authorization code" },
        { status: 400 }
      );
    }

    // Exchange code for session
    const session = await exchangeCodeForSession(code);

    // Store session in cookie (await required in Next.js 15+)
    const cookieStore = await cookies();
    cookieStore.set(SESSION_CONFIG.cookieName, JSON.stringify(session), {
      ...SESSION_CONFIG.cookieOptions,
      expires: new Date(session.expiresAt),
    });

    // Extract redirect URL from state (if present)
    let redirectUrl = "/agents"; // Redirect to agents page (dashboard doesn't have index)
    if (state) {
      try {
        const stateData = JSON.parse(state);
        if (stateData.redirectUrl) {
          redirectUrl = stateData.redirectUrl;
        }
      } catch {
        // Invalid state, use default
      }
    }

    // Redirect to the intended page
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  } catch (error) {
    console.error("Callback error:", error);
    // Redirect to login with error
    return NextResponse.redirect(
      new URL("/login?error=authentication_failed", request.url)
    );
  }
}
