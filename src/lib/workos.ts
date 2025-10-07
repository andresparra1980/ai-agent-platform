/**
 * WorkOS Client Configuration for Next.js
 *
 * Provides authentication utilities using WorkOS SDK.
 * Handles user authentication, session management, and organization access.
 */

import { WorkOS } from "@workos-inc/node";

// Validate environment variables
if (!process.env.WORKOS_API_KEY) {
  throw new Error(
    "WORKOS_API_KEY is not set. Add it to your .env.local file."
  );
}

if (!process.env.WORKOS_CLIENT_ID) {
  throw new Error(
    "WORKOS_CLIENT_ID is not set. Add it to your .env.local file."
  );
}

/**
 * WorkOS client instance
 * Use this for server-side operations (API routes, server components)
 */
export const workos = new WorkOS(process.env.WORKOS_API_KEY);

/**
 * WorkOS Client ID for OAuth flows
 */
export const WORKOS_CLIENT_ID = process.env.WORKOS_CLIENT_ID;

/**
 * WorkOS redirect URI for OAuth callback
 * Defaults to /auth/callback in development
 */
export const WORKOS_REDIRECT_URI =
  process.env.WORKOS_REDIRECT_URI ||
  `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/callback`;

/**
 * Session configuration
 */
export const SESSION_CONFIG = {
  cookieName: "workos-session",
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  },
};

/**
 * Get authorization URL for WorkOS OAuth
 *
 * @param provider - Auth provider (e.g., "authkit", "google", "microsoft")
 * @param state - Optional state parameter for CSRF protection
 * @returns Authorization URL to redirect user to
 */
export function getAuthorizationUrl(provider: string = "authkit", state?: string): string {
  return workos.userManagement.getAuthorizationUrl({
    clientId: WORKOS_CLIENT_ID,
    redirectUri: WORKOS_REDIRECT_URI,
    provider,
    state,
  });
}

/**
 * Session data structure
 */
export interface WorkOSSession {
  userId: string;
  organizationId: string;
  email: string;
  name?: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

/**
 * Exchange authorization code for user session
 *
 * @param code - Authorization code from OAuth callback
 * @returns WorkOS session data
 */
export async function exchangeCodeForSession(
  code: string
): Promise<WorkOSSession> {
  const { user, organizationId, accessToken, refreshToken } =
    await workos.userManagement.authenticateWithCode({
      clientId: WORKOS_CLIENT_ID,
      code,
    });

  // If user doesn't have an organization, create one automatically
  // This is common for new signups on WorkOS free tier
  let finalOrgId = organizationId;

  if (!finalOrgId) {
    console.log("User not associated with org, creating new organization for:", user.email);

    // Create a new organization for this user
    const orgName = user.email.split('@')[0] + "'s Organization";
    const newOrg = await workos.organizations.createOrganization({
      name: orgName,
    });

    finalOrgId = newOrg.id;

    // Add user to the newly created organization
    await workos.userManagement.createOrganizationMembership({
      userId: user.id,
      organizationId: finalOrgId,
    });

    console.log("Created organization:", finalOrgId, "for user:", user.email);
  }

  return {
    userId: user.id,
    organizationId: finalOrgId,
    email: user.email,
    name: user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : user.firstName || undefined,
    accessToken,
    refreshToken,
    expiresAt: Date.now() + 60 * 60 * 1000, // 1 hour from now
  };
}

/**
 * Refresh access token using refresh token
 *
 * @param refreshToken - Refresh token from session
 * @returns New session data with refreshed tokens
 */
export async function refreshSession(
  refreshToken: string
): Promise<WorkOSSession> {
  const { user, organizationId, accessToken, refreshToken: newRefreshToken } =
    await workos.userManagement.authenticateWithRefreshToken({
      clientId: WORKOS_CLIENT_ID,
      refreshToken,
    });

  if (!organizationId) {
    throw new Error("User is not associated with an organization");
  }

  return {
    userId: user.id,
    organizationId,
    email: user.email,
    name: user.firstName && user.lastName
      ? `${user.firstName} ${user.lastName}`
      : user.firstName || undefined,
    accessToken,
    refreshToken: newRefreshToken,
    expiresAt: Date.now() + 60 * 60 * 1000, // 1 hour from now
  };
}

/**
 * Get user profile from WorkOS
 *
 * @param userId - WorkOS user ID
 * @returns User profile data
 */
export async function getUserProfile(userId: string) {
  return await workos.userManagement.getUser(userId);
}

/**
 * Get organization details from WorkOS
 *
 * @param organizationId - WorkOS organization ID
 * @returns Organization data
 */
export async function getOrganization(organizationId: string) {
  return await workos.organizations.getOrganization(organizationId);
}

/**
 * Sign out user by revoking session
 *
 * @param sessionId - WorkOS session ID to revoke
 */
export async function signOut(sessionId: string): Promise<void> {
  try {
    await workos.userManagement.revokeSession({ sessionId });
  } catch (error) {
    console.error("Error revoking WorkOS session:", error);
    // Don't throw - allow client-side cleanup to proceed
  }
}
