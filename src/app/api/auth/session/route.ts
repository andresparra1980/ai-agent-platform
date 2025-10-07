/**
 * API Route: GET /api/auth/session
 *
 * Returns the current WorkOS session for the authenticated user.
 * Used by Convex client to get the access token.
 */

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_CONFIG } from "@/lib/workos";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_CONFIG.cookieName);

    if (!sessionCookie) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const session = JSON.parse(sessionCookie.value);

    // Return only the access token (not the full session)
    return NextResponse.json({
      accessToken: session.accessToken,
      userId: session.userId,
      organizationId: session.organizationId,
    });
  } catch (error) {
    console.error("Session fetch error:", error);
    return NextResponse.json(
      { error: "Invalid session" },
      { status: 401 }
    );
  }
}
