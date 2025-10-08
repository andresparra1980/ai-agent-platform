/**
 * Convex Auth with Clerk
 *
 * Authentication is handled by Clerk.
 * This file provides helper functions for auth in Convex functions.
 */

import { QueryCtx, MutationCtx } from "./_generated/server";

/**
 * Authentication result containing user and organization identifiers
 */
export interface AuthResult {
  userId: string; // User ID
  organizationId: string; // Organization ID (tenant boundary)
  email?: string; // User email (optional)
  name?: string; // User name (optional)
}

/**
 * Requires authentication and extracts user/organization from Clerk session.
 *
 * @throws Error if user is not authenticated or organizationId is missing
 * @returns AuthResult with userId and organizationId
 */
export async function requireAuth(
  ctx: QueryCtx | MutationCtx
): Promise<AuthResult> {
  // Get user identity from Clerk via Convex
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    throw new Error("Unauthenticated: No valid session token");
  }

  // Clerk's subject is the user ID
  const clerkUserId = identity.subject;

  // Get user data from users table - try by clerkId or userId
  let user = await ctx.db
    .query("users")
    .filter((q) => q.eq(q.field("clerkId"), clerkUserId))
    .first();

  // Fallback to userId for migration
  if (!user) {
    user = await ctx.db
      .query("users")
      .withIndex("by_user_id", (q) => q.eq("userId", clerkUserId))
      .first();
  }

  if (!user) {
    throw new Error("User not found in database. Please complete onboarding.");
  }

  return {
    userId: clerkUserId,
    organizationId: user.organizationId,
    email: identity.email,
    name: identity.name,
  };
}

/**
 * Optional authentication - returns null if not authenticated.
 * Use when authentication is optional (e.g., public endpoints).
 *
 * @returns AuthResult or null if not authenticated
 */
export async function optionalAuth(
  ctx: QueryCtx | MutationCtx
): Promise<AuthResult | null> {
  try {
    return await requireAuth(ctx);
  } catch {
    return null;
  }
}

/**
 * Requires admin role for the organization.
 * First checks authentication, then verifies user has admin role.
 *
 * @throws Error if user is not authenticated or not an admin
 */
export async function requireAdmin(
  ctx: QueryCtx | MutationCtx
): Promise<AuthResult> {
  const authResult = await requireAuth(ctx);

  // Query users table to check role
  const user = await ctx.db
    .query("users")
    .withIndex("by_user_id", (q) => q.eq("userId", authResult.userId))
    .first();

  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Admin role required");
  }

  return authResult;
}

/**
 * Verifies that a resource belongs to the authenticated organization.
 * Use this to prevent cross-organization access.
 *
 * @param ctx Convex context
 * @param resourceOrgId Organization ID of the resource being accessed
 * @throws Error if organizationId doesn't match
 */
export async function verifyOrganizationAccess(
  ctx: QueryCtx | MutationCtx,
  resourceOrgId: string
): Promise<void> {
  const { organizationId } = await requireAuth(ctx);

  if (resourceOrgId !== organizationId) {
    // Return generic error to avoid timing attacks
    throw new Error("Resource not found");
  }
}
