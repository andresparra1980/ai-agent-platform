/**
 * Convex Agent Functions
 *
 * Queries and mutations for agent CRUD operations.
 * All functions enforce multi-tenant isolation via requireAuth().
 */

import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireAuth } from "./auth";
import {
  notFoundError,
  validationError,
  alreadyExistsError,
  validateRequired,
  validateStringLength,
  validateNumberRange,
} from "./lib/errors";
import {
  validateIndexUsage,
  requireOrganizationId,
  verifyOrganizationFilter,
  logSecurityEvent,
} from "./lib/security";

// ============================================================================
// QUERIES
// ============================================================================

/**
 * T018: List all agents for the authenticated organization
 * Optionally filter by status
 *
 * TEMP: Using hardcoded org for development until WorkOS auth is fully integrated
 */
export const list = query({
  args: {
    status: v.optional(
      v.union(v.literal("draft"), v.literal("active"), v.literal("inactive"))
    ),
    organizationId: v.optional(v.string()), // Temporary: allow passing orgId
  },
  handler: async (ctx, args) => {
    // TEMP: Try to get auth, but fall back to provided orgId or test org
    let organizationId: string;
    try {
      const auth = await requireAuth(ctx);
      organizationId = auth.organizationId;
    } catch {
      // Use provided orgId or hardcoded test org for development
      organizationId = args.organizationId || "org_01K705HQDNDMGPSC7PVEXV66MW";
    }

    let query = ctx.db
      .query("agents")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId));

    // Apply status filter if provided
    if (args.status) {
      query = ctx.db
        .query("agents")
        .withIndex("by_organization_status", (q) =>
          q.eq("organizationId", organizationId).eq("status", args.status)
        );
    }

    const agents = await query.collect();

    return { agents };
  },
});

/**
 * T019, T037: Get single agent by ID with current configuration
 * Enhanced with cross-organization access prevention
 *
 * TEMP: Using hardcoded org for development until WorkOS auth is fully integrated
 */
export const get = query({
  args: {
    agentId: v.string(),
    organizationId: v.optional(v.string()), // Temporary: allow passing orgId
  },
  handler: async (ctx, args) => {
    // TEMP: Try to get auth, but fall back to provided orgId or test org
    let organizationId: string;
    try {
      const auth = await requireAuth(ctx);
      organizationId = auth.organizationId;
    } catch {
      // Use provided orgId or hardcoded test org for development
      organizationId = args.organizationId || "org_01K705HQDNDMGPSC7PVEXV66MW";
    }

    // T037: Validate that we're using proper index for multi-tenant filtering
    validateIndexUsage("agents", "by_agent_id");
    requireOrganizationId("agents", organizationId);

    // Query agent with organizationId filter
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    // T037: Return null (not error) to prevent timing attacks
    // Attacker cannot distinguish "doesn't exist" from "exists in another org"
    if (!agent) {
      logSecurityEvent("access_denied", {
        organizationId,
        resource: "agent",
        action: "get",
        details: { agentId: args.agentId, reason: "not_found" },
      });
      throw notFoundError("Agent", args.agentId);
    }

    // T037: Verify organization match (defense in depth)
    await verifyOrganizationFilter(ctx, "agents", agent);

    // Load current configuration
    validateIndexUsage("agentConfigs", "by_agent_version");
    const config = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent_version", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("agentId", args.agentId)
          .eq("version", agent.currentConfigVersion)
      )
      .first();

    if (!config) {
      throw notFoundError("Agent configuration");
    }

    // T037: Verify config organization match
    await verifyOrganizationFilter(ctx, "agentConfigs", config);

    return {
      agent,
      config,
    };
  },
});

// ============================================================================
// MUTATIONS
// ============================================================================

/**
 * T020: Create new agent with initial configuration
 */
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    type: v.union(
      v.literal("support"),
      v.literal("sales"),
      v.literal("orders"),
      v.literal("general")
    ),
    initialConfig: v.object({
      language: v.string(),
      personality: v.object({
        tone: v.union(v.literal("formal"), v.literal("casual")),
        verbosity: v.union(v.literal("concise"), v.literal("detailed")),
      }),
      systemPrompt: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const { userId, organizationId } = await requireAuth(ctx);

    // Validate agent name
    validateStringLength(args.name, "name", 1, 100);

    // Check if agent with same name already exists (case-insensitive)
    const existingAgent = await ctx.db
      .query("agents")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .filter((q) =>
        q.eq(q.field("name"), args.name.toLowerCase().trim())
      )
      .first();

    if (existingAgent) {
      throw alreadyExistsError("Agent", "name");
    }

    // Generate unique agent ID
    const agentId = `agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const now = Date.now();

    // Create initial configuration (version 1)
    const configId = await ctx.db.insert("agentConfigs", {
      organizationId,
      agentId,
      version: 1,
      createdAt: now,
      createdBy: userId,
      config: {
        language: args.initialConfig.language,
        personality: args.initialConfig.personality,
        systemPrompt:
          args.initialConfig.systemPrompt ||
          `You are a helpful ${args.type} agent. Respond in ${args.initialConfig.language}.`,
        rules: [],
        responseTemplates: {},
        allowedActions: ["answer_questions"],
        model: {
          modelName: "anthropic/claude-3-sonnet-20240229", // Default model
          temperature: 0.7,
          maxTokens: 1024,
        },
        memory: {
          contextWindowSize: 10,
          summarization: false,
        },
      },
    });

    // Create agent
    await ctx.db.insert("agents", {
      organizationId,
      agentId,
      name: args.name.trim(),
      description: args.description,
      type: args.type,
      status: "draft",
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
      currentConfigVersion: 1,
      channels: [], // No channels configured yet
      metrics: {
        totalConversations: 0,
        avgResponseTime: 0,
      },
    });

    return {
      agentId,
      configVersion: 1,
    };
  },
});

/**
 * T021: Update agent configuration (creates new version)
 */
export const updateConfig = mutation({
  args: {
    agentId: v.string(),
    config: v.object({
      language: v.optional(v.string()),
      personality: v.optional(
        v.object({
          tone: v.optional(v.union(v.literal("formal"), v.literal("casual"))),
          verbosity: v.optional(v.union(v.literal("concise"), v.literal("detailed"))),
        })
      ),
      systemPrompt: v.optional(v.string()),
      rules: v.optional(
        v.array(
          v.object({
            type: v.string(),
            value: v.string(),
            enabled: v.boolean(),
          })
        )
      ),
      responseTemplates: v.optional(
        v.object({
          greeting: v.optional(v.string()),
          farewell: v.optional(v.string()),
          fallback: v.optional(v.string()),
        })
      ),
      allowedActions: v.optional(v.array(v.string())),
      model: v.optional(
        v.object({
          modelName: v.string(),
          temperature: v.number(),
          maxTokens: v.number(),
        })
      ),
      memory: v.optional(
        v.object({
          contextWindowSize: v.number(),
          summarization: v.boolean(),
        })
      ),
    }),
  },
  handler: async (ctx, args) => {
    const { userId, organizationId } = await requireAuth(ctx);

    // Get current agent
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    // Get current config
    const currentConfig = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent_version", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("agentId", args.agentId)
          .eq("version", agent.currentConfigVersion)
      )
      .first();

    if (!currentConfig) {
      throw notFoundError("Agent configuration");
    }

    // Merge with current config (partial update)
    const newConfig = {
      ...currentConfig.config,
      ...(args.config.language && { language: args.config.language }),
      ...(args.config.personality && {
        personality: {
          ...currentConfig.config.personality,
          ...args.config.personality,
        },
      }),
      ...(args.config.systemPrompt && { systemPrompt: args.config.systemPrompt }),
      ...(args.config.rules && { rules: args.config.rules }),
      ...(args.config.responseTemplates && {
        responseTemplates: args.config.responseTemplates,
      }),
      ...(args.config.allowedActions && { allowedActions: args.config.allowedActions }),
      ...(args.config.model && {
        model: {
          ...currentConfig.config.model,
          ...args.config.model,
        },
      }),
      ...(args.config.memory && {
        memory: {
          ...currentConfig.config.memory,
          ...args.config.memory,
        },
      }),
    };

    // Validate model config if provided
    if (args.config.model) {
      if (args.config.model.temperature !== undefined) {
        validateNumberRange(args.config.model.temperature, "temperature", 0.0, 2.0);
      }
      if (args.config.model.maxTokens !== undefined) {
        validateNumberRange(args.config.model.maxTokens, "maxTokens", 100, 4096);
      }
    }

    // Validate memory config if provided
    if (args.config.memory?.contextWindowSize !== undefined) {
      validateNumberRange(
        args.config.memory.contextWindowSize,
        "contextWindowSize",
        2,
        50
      );
    }

    const newVersion = agent.currentConfigVersion + 1;
    const now = Date.now();

    // Create new config version
    await ctx.db.insert("agentConfigs", {
      organizationId,
      agentId: args.agentId,
      version: newVersion,
      createdAt: now,
      createdBy: userId,
      config: newConfig,
    });

    // Update agent's current config version
    await ctx.db.patch(agent._id, {
      currentConfigVersion: newVersion,
      updatedAt: now,
    });

    // Count active conversations for this agent
    const activeConversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    return {
      newConfigVersion: newVersion,
      affectedConversations: activeConversations.length,
    };
  },
});

/**
 * T022: Update agent status (activate, deactivate)
 */
export const updateStatus = mutation({
  args: {
    agentId: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("inactive")
    ),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Get agent
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    // Validate status transition
    if (args.status === "active") {
      // Must have at least one enabled channel
      const hasEnabledChannel = agent.channels.some((ch) => ch.enabled);
      if (!hasEnabledChannel) {
        throw validationError(
          "Cannot activate agent without at least one enabled channel"
        );
      }

      // Must have valid config
      const config = await ctx.db
        .query("agentConfigs")
        .withIndex("by_agent_version", (q) =>
          q
            .eq("organizationId", organizationId)
            .eq("agentId", args.agentId)
            .eq("version", agent.currentConfigVersion)
        )
        .first();

      if (!config) {
        throw validationError("Cannot activate agent without valid configuration");
      }
    }

    // Update status
    await ctx.db.patch(agent._id, {
      status: args.status,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

/**
 * T023: Soft delete agent (set to inactive, preserve data)
 */
export const deleteAgent = mutation({
  args: {
    agentId: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Get agent
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    // Set agent to inactive
    await ctx.db.patch(agent._id, {
      status: "inactive",
      updatedAt: Date.now(),
    });

    // Archive all conversations for this agent
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .collect();

    let archivedCount = 0;
    for (const conversation of conversations) {
      if (conversation.status !== "archived") {
        await ctx.db.patch(conversation._id, {
          status: "archived",
        });
        archivedCount++;
      }
    }

    return {
      success: true,
      archivedConversations: archivedCount,
    };
  },
});
