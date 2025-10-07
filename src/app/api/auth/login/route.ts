/**
 * API Route: POST /api/auth/login
 *
 * Returns WorkOS authorization URL for login flow.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAuthorizationUrl } from "@/lib/workos";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { redirectUrl } = body;

    // Generate state parameter for CSRF protection
    const state = JSON.stringify({
      redirectUrl: redirectUrl || "/dashboard",
      timestamp: Date.now(),
    });

    // Get WorkOS authorization URL
    const authUrl = getAuthorizationUrl("authkit", state);

    return NextResponse.json({ authUrl });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Failed to initiate login" },
      { status: 500 }
    );
  }
}
