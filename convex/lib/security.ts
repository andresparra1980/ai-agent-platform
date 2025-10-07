/**
 * T036, T039: Security & Multi-Tenant Isolation Verification
 *
 * Security utilities to verify organizational isolation and prevent
 * cross-organization data access. Provides automated validation of
 * organizationId filtering in all queries.
 */

import { QueryCtx, MutationCtx } from "../_generated/server";
import { requireAuth, verifyOrganizationAccess } from "../auth";
import { unauthorizedError } from "./errors";

/**
 * List of all Convex tables that require organizationId filtering
 */
const MULTI_TENANT_TABLES = [
  "organizations",
  "users",
  "agents",
  "agentConfigs",
  "conversations",
  "messages",
] as const;

type MultiTenantTable = (typeof MULTI_TENANT_TABLES)[number];

/**
 * Maps each multi-tenant table to its valid indexes that enforce organizationId filtering.
 * Used by validateIndexUsage() to ensure queries use proper indexes.
 */
const VALID_INDEXES_BY_TABLE: Record<MultiTenantTable, string[]> = {
  organizations: ["by_org_id"],
  users: ["by_organization", "by_user_id"],
  agents: ["by_organization", "by_organization_status", "by_agent_id"],
  agentConfigs: ["by_agent", "by_agent_version"],
  conversations: [
    "by_organization_agent",
    "by_organization_customer",
    "by_conversation_id",
    "by_status",
    "by_last_message",
  ],
  messages: ["by_conversation", "by_message_id"],
};

/**
 * T036: Validates that a query uses an index that enforces organizationId filtering.
 * This is a compile-time/runtime check to catch queries that bypass multi-tenant isolation.
 *
 * @param table Table name being queried
 * @param indexUsed Index name used in the query
 * @throws Error if index doesn't enforce organizationId filtering
 */
export function validateIndexUsage(
  table: string,
  indexUsed: string
): void {
  // Check if table requires multi-tenant filtering
  if (!MULTI_TENANT_TABLES.includes(table as MultiTenantTable)) {
    return; // Non-tenant table, no validation needed
  }

  const validIndexes = VALID_INDEXES_BY_TABLE[table as MultiTenantTable];

  if (!validIndexes.includes(indexUsed)) {
    logSecurityEvent("access_denied", {
      resource: table,
      action: "query",
      details: {
        reason: "Invalid index used",
        indexUsed,
        validIndexes,
      },
    });
    throw new Error(
      `[SECURITY] Index '${indexUsed}' on table '${table}' does not enforce organizationId filtering. ` +
        `Valid indexes: ${validIndexes.join(", ")}`
    );
  }
}

/**
 * T036: Requires that organizationId is provided for multi-tenant queries.
 * Throws error if organizationId is missing for a multi-tenant table.
 *
 * @param table Table name being queried
 * @param organizationId Organization ID from authenticated session
 * @throws Error if organizationId is missing for multi-tenant table
 */
export function requireOrganizationId(
  table: string,
  organizationId: string | undefined
): asserts organizationId is string {
  if (!MULTI_TENANT_TABLES.includes(table as MultiTenantTable)) {
    return; // Non-tenant table, no requirement
  }

  if (!organizationId) {
    logSecurityEvent("access_denied", {
      resource: table,
      action: "query",
      details: { reason: "Missing organizationId" },
    });
    throw new Error(
      `[SECURITY] organizationId is required for table '${table}' but was not provided`
    );
  }
}

/**
 * T039: Verify that all database queries filter by organizationId
 * This is a runtime check to catch any queries that might leak data.
 * Validates query results match the authenticated user's organization.
 *
 * @param ctx Convex context
 * @param tableName Table name being queried
 * @param queryResult Result from database query (single doc or array)
 * @throws Error if organizationId mismatch detected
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
    if (
      queryResult.organizationId &&
      queryResult.organizationId !== organizationId
    ) {
      logSecurityEvent("cross_org_attempt", {
        organizationId,
        resource: tableName,
        action: "access",
        details: {
          expected: organizationId,
          actual: queryResult.organizationId,
          documentId: queryResult._id,
        },
      });
      throw unauthorizedError("Access denied: Organization mismatch");
    }
    return;
  }

  // For array of documents
  for (const doc of queryResult) {
    if (doc.organizationId && doc.organizationId !== organizationId) {
      logSecurityEvent("cross_org_attempt", {
        organizationId,
        resource: tableName,
        action: "access",
        details: {
          expected: organizationId,
          actual: doc.organizationId,
          documentId: doc._id,
        },
      });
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
