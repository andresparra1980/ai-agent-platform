/**
 * WorkOS Authentication Helper for Convex
 *
 * Provides authentication utilities for Convex queries and mutations.
 * All functions that require authentication MUST call requireAuth() first.
 *
 * T041: Enhanced with WorkOS session validation
 * T042: Enhanced with authentication and authorization event logging
 */

import { QueryCtx, MutationCtx } from "./_generated/server";
import { logSecurityEvent } from "./lib/security";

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
 * T041: Enhanced with WorkOS session validation
 * T042: Logs all authentication events for audit trail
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

  // T042: Log authentication attempt
  if (!identity) {
    logSecurityEvent("auth_failure", {
      details: { reason: "No session token provided" },
    });
    throw new Error("Unauthenticated: No valid session token");
  }

  // T041: Validate that identity has required fields
  if (!identity.subject) {
    logSecurityEvent("auth_failure", {
      details: { reason: "Session token missing user ID (subject)" },
    });
    throw new Error("Invalid session: Missing user ID");
  }

  // T041: Extract and validate organizationId from WorkOS session token
  // WorkOS provides this in the token claims as 'orgId'
  const organizationId = identity.orgId as string | undefined;

  if (!organizationId) {
    logSecurityEvent("auth_failure", {
      userId: identity.subject,
      details: { reason: "Session token missing organizationId claim" },
    });
    throw new Error(
      "No organization: User session is missing organizationId claim. " +
        "Ensure WorkOS authentication includes organization membership."
    );
  }

  // T041: Validate organizationId format
  if (typeof organizationId !== "string" || organizationId.trim() === "") {
    logSecurityEvent("auth_failure", {
      userId: identity.subject,
      details: {
        reason: "Invalid organizationId format",
        orgId: organizationId,
      },
    });
    throw new Error("Invalid organization: organizationId must be a non-empty string");
  }

  const authResult: AuthResult = {
    userId: identity.subject, // WorkOS user ID
    organizationId, // WorkOS organization ID
    email: identity.email,
    name: identity.name,
  };

  // T042: Log successful authentication
  logSecurityEvent("auth_success", {
    userId: authResult.userId,
    organizationId: authResult.organizationId,
    details: { email: authResult.email },
  });

  return authResult;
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
 * T042: Enhanced with authorization event logging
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
    // T042: Log authorization failure
    logSecurityEvent("access_denied", {
      userId: auth.userId,
      organizationId: auth.organizationId,
      action: "admin_required",
      details: {
        reason: "User does not have admin role",
        userRole: user?.role || "not_found",
      },
    });
    throw new Error("Unauthorized: Admin role required");
  }

  // T042: Log successful admin access
  logSecurityEvent("auth_success", {
    userId: auth.userId,
    organizationId: auth.organizationId,
    action: "admin_access_granted",
  });

  return auth;
}

/**
 * Verifies that a resource belongs to the authenticated organization.
 * Use this to prevent cross-organization access.
 *
 * T042: Enhanced with cross-org access logging
 *
 * @param ctx Convex context
 * @param resourceOrgId Organization ID of the resource being accessed
 * @throws Error if organizationId doesn't match
 */
export async function verifyOrganizationAccess(
  ctx: QueryCtx | MutationCtx,
  resourceOrgId: string
): Promise<void> {
  const { userId, organizationId } = await requireAuth(ctx);

  if (resourceOrgId !== organizationId) {
    // T042: Log cross-organization access attempt
    logSecurityEvent("cross_org_attempt", {
      userId,
      organizationId,
      action: "resource_access",
      details: {
        attemptedOrgId: resourceOrgId,
        reason: "Organization ID mismatch",
      },
    });

    // Return generic error to avoid timing attacks
    // Don't reveal that the resource exists in another organization
    throw new Error("Resource not found");
  }
}
