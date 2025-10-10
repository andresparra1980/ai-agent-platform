/**
 * Convex Client Configuration for Next.js
 *
 * Sets up the Convex client and provider for use in React components.
 * Handles authentication and real-time subscriptions.
 */

import { ConvexReactClient } from "convex/react";

// Validate environment variable
if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
  throw new Error(
    "NEXT_PUBLIC_CONVEX_URL is not set. Add it to your .env.local file."
  );
}

/**
 * Convex client instance
 * Use this in server components or when you need direct access to the client.
 */
export const convex = new ConvexReactClient(
  process.env.NEXT_PUBLIC_CONVEX_URL
);

/**
 * Get Convex client with authentication token
 * Call this when you need to set the auth token manually.
 *
 * @param token - WorkOS session token
 */
export function setConvexAuth(token: string) {
  // Convex expects an AuthTokenFetcher: () => Promise<string | null>
  convex.setAuth(async () => token);
}

/**
 * Clear Convex authentication
 * Call this on logout.
 */
export function clearConvexAuth() {
  convex.clearAuth();
}
