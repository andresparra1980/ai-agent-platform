/**
 * WorkOS Authentication Helper for Convex
 *
 * Provides authentication utilities for Convex queries and mutations.
 * All functions that require authentication MUST call requireAuth() first.
 */

import { QueryCtx, MutationCtx } from "./_generated/server";

/**
 * Authentication result containing user and organization identifiers
 */
export interface AuthResult {
  userId: string; // WorkOS user ID
  organizationId: string; // WorkOS organization ID (tenant boundary)
  email?: string; // User email (optional)
  name?: string; // User name (optional)
}

/**
 * Requires authentication and extracts user/organization from session.
 *
 * @throws Error if user is not authenticated or organizationId is missing
 * @returns AuthResult with userId and organizationId
 *
 * Usage in Convex function:
 * ```typescript
 * export const myQuery = query({
 *   handler: async (ctx) => {
 *     const { userId, organizationId } = await requireAuth(ctx);
 *     // Now query with organizationId filter...
 *   }
 * });
 * ```
 */
export async function requireAuth(
  ctx: QueryCtx | MutationCtx
): Promise<AuthResult> {
  // Get user identity from Convex auth context
  const identity = await ctx.auth.getUserIdentity();

  if (!identity) {
    throw new Error("Unauthenticated: No valid session token");
  }

  // Extract organizationId from WorkOS session token
  // WorkOS provides this in the token claims
  const organizationId = identity.orgId as string | undefined;

  if (!organizationId) {
    throw new Error(
      "No organization: User session is missing organizationId claim"
    );
  }

  return {
    userId: identity.subject, // WorkOS user ID
    organizationId, // WorkOS organization ID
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
  const auth = await requireAuth(ctx);

  // Query users table to check role
  const user = await ctx.db
    .query("users")
    .withIndex("by_user_id", (q) => q.eq("userId", auth.userId))
    .first();

  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Admin role required");
  }

  return auth;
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
