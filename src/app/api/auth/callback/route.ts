/**
 * API Route: POST /api/auth/callback
 *
 * Handles OAuth callback from WorkOS.
 * Exchanges authorization code for session and sets session cookie.
 */

import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForSession, SESSION_CONFIG } from "@/lib/workos";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code } = body;

    if (!code) {
      return NextResponse.json(
        { error: "Missing authorization code" },
        { status: 400 }
      );
    }

    // Exchange code for session
    const session = await exchangeCodeForSession(code);

    // Store session in cookie
    cookies().set(SESSION_CONFIG.cookieName, JSON.stringify(session), {
      ...SESSION_CONFIG.cookieOptions,
      expires: new Date(session.expiresAt),
    });

    // Extract redirect URL from state (if present)
    let redirectUrl = "/dashboard";
    try {
      // State might contain redirect URL (set in login/signup API routes)
      // For now, default to dashboard
    } catch {
      // Invalid state, use default
    }

    return NextResponse.json({
      session,
      redirectUrl,
    });
  } catch (error) {
    console.error("Callback error:", error);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
