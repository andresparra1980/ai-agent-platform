/**
 * T035: Security & Multi-Tenant Isolation Verification
 *
 * Security utilities to verify organizational isolation and prevent
 * cross-organization data access.
 */

import { QueryCtx, MutationCtx } from "../_generated/server";
import { requireAuth, verifyOrganizationAccess } from "../auth";
import { unauthorizedError } from "./errors";

/**
 * Verify that all database queries filter by organizationId
 * This is a runtime check to catch any queries that might leak data
 */
export async function verifyOrganizationFilter(
  ctx: QueryCtx | MutationCtx,
  tableName: string,
  queryResult: any
): Promise<void> {
  const { organizationId } = await requireAuth(ctx);

  // If result is null/undefined, no verification needed
  if (!queryResult) {
    return;
  }

  // For single document
  if (!Array.isArray(queryResult)) {
    if (queryResult.organizationId !== organizationId) {
      console.error(
        `[SECURITY] Organization mismatch in ${tableName}`,
        {
          expected: organizationId,
          actual: queryResult.organizationId,
          document: queryResult._id,
        }
      );
      throw unauthorizedError("Access denied: Organization mismatch");
    }
    return;
  }

  // For array of documents
  for (const doc of queryResult) {
    if (doc.organizationId !== organizationId) {
      console.error(
        `[SECURITY] Organization mismatch in ${tableName} array`,
        {
          expected: organizationId,
          actual: doc.organizationId,
          document: doc._id,
        }
      );
      throw unauthorizedError("Access denied: Organization mismatch detected");
    }
  }
}

/**
 * Log security events for audit trail
 */
export function logSecurityEvent(
  event: "auth_success" | "auth_failure" | "access_denied" | "cross_org_attempt",
  context: {
    userId?: string;
    organizationId?: string;
    resource?: string;
    action?: string;
    details?: any;
  }
): void {
  console.log("[SECURITY]", {
    event,
    timestamp: new Date().toISOString(),
    ...context,
  });
}

/**
 * Verify agent ownership before modification
 */
export async function verifyAgentOwnership(
  ctx: QueryCtx | MutationCtx,
  agentOrganizationId: string
): Promise<void> {
  const { organizationId } = await requireAuth(ctx);

  if (agentOrganizationId !== organizationId) {
    logSecurityEvent("cross_org_attempt", {
      organizationId,
      resource: "agent",
      action: "modify",
      details: { attemptedOrgId: agentOrganizationId },
    });
    throw unauthorizedError("You don't have permission to modify this agent");
  }
}

/**
 * Verify conversation ownership before access
 */
export async function verifyConversationOwnership(
  ctx: QueryCtx | MutationCtx,
  conversationOrganizationId: string
): Promise<void> {
  const { organizationId } = await requireAuth(ctx);

  if (conversationOrganizationId !== organizationId) {
    logSecurityEvent("cross_org_attempt", {
      organizationId,
      resource: "conversation",
      action: "access",
      details: { attemptedOrgId: conversationOrganizationId },
    });
    throw unauthorizedError("You don't have permission to access this conversation");
  }
}

/**
 * Sanitize input to prevent injection attacks
 */
export function sanitizeInput(input: string): string {
  // Remove any potentially harmful characters
  return input
    .replace(/[<>]/g, "") // Remove < and >
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+=/gi, "") // Remove event handlers like onclick=
    .trim();
}

/**
 * Validate that required security headers are present
 * (for use in HTTP actions)
 */
export function validateSecurityHeaders(headers: Headers): void {
  // Check for required headers
  const requiredHeaders = ["user-agent"];

  for (const header of requiredHeaders) {
    if (!headers.has(header)) {
      logSecurityEvent("access_denied", {
        details: { reason: `Missing required header: ${header}` },
      });
      throw unauthorizedError(`Missing required header: ${header}`);
    }
  }
}

/**
 * Rate limiting helper (stores in-memory for now, should use DB in production)
 */
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || record.resetAt < now) {
    // New window
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return true;
  }

  if (record.count >= maxRequests) {
    // Rate limit exceeded
    logSecurityEvent("access_denied", {
      details: {
        reason: "Rate limit exceeded",
        key,
        maxRequests,
        windowMs,
      },
    });
    return false;
  }

  // Increment counter
  record.count++;
  return true;
}

/**
 * Clean up old rate limit entries (call periodically)
 */
export function cleanupRateLimits(): void {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (record.resetAt < now) {
      rateLimitStore.delete(key);
    }
  }
}
