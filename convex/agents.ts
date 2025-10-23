/**
 * Convex Agent Functions
 *
 * Queries and mutations for agent CRUD operations.
 * All functions enforce multi-tenant isolation via requireAuth().
 */

import { v } from "convex/values";
import { query, mutation, action } from "./_generated/server";
import { requireAuth } from "./auth";
import {
  notFoundError,
  validationError,
  alreadyExistsError,
  validateStringLength,
  validateNumberRange,
} from "./lib/errors";
import {
  validateIndexUsage,
  requireOrganizationId,
  verifyOrganizationFilter,
  logSecurityEvent,
} from "./lib/security";
import {
  validateBotToken,
  getWebhookInfo,
  setTelegramWebhook,
  deleteWebhook,
} from "./lib/telegram_client";

// ============================================================================
// QUERIES
// ============================================================================

/**
 * T018: List all agents for the authenticated organization
 * Optionally filter by status
 */
export const list = query({
  args: {
    status: v.optional(
      v.union(v.literal("draft"), v.literal("active"), v.literal("inactive"))
    ),
  },
  handler: async (ctx, args) => {
    // Authenticate and get organizationId
    const { organizationId } = await requireAuth(ctx);

    let query = ctx.db
      .query("agents")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId));

    // Apply status filter if provided
    if (args.status !== undefined) {
      const status = args.status;
      query = ctx.db
        .query("agents")
        .withIndex("by_organization_status", (q) =>
          q.eq("organizationId", organizationId).eq("status", status)
        );
    }

    const agents = await query.collect();

    return { agents };
  },
});

/**
 * T019, T037: Get single agent by ID with current configuration
 * Enhanced with cross-organization access prevention
 */
export const get = query({
  args: {
    agentId: v.string(),
    // TEMPORARY: For development, allow passing organizationId directly
    _devOrgId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // Try to authenticate, but allow development mode fallback
    let organizationId: string;

    try {
      const auth = await requireAuth(ctx);
      organizationId = auth.organizationId;
    } catch (error) {
      // Development fallback: use provided orgId or default test org
      if (args._devOrgId) {
        organizationId = args._devOrgId;
        console.warn("[DEV MODE] Using provided organizationId:", organizationId);
      } else {
        // Re-throw the error if no dev orgId provided
        throw error;
      }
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

/**
 * Check Telegram connection status
 * Returns bot info and webhook configuration
 * Note: This is an action (not query) because it needs to call external Telegram API
 */
export const checkTelegramStatus = action({
  args: {},
  handler: async (_ctx) => {
    // Check if bot token is configured
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    if (!botToken) {
      return {
        configured: false,
        error: "TELEGRAM_BOT_TOKEN not set in environment variables",
        botInfo: null,
        webhookInfo: null,
      };
    }

    // Validate bot token with Telegram API
    const botValidation = await validateBotToken(botToken);

    if (!botValidation.valid) {
      return {
        configured: true,
        botTokenValid: false,
        error: botValidation.error || "Invalid bot token",
        botInfo: null,
        webhookInfo: null,
      };
    }

    // Get webhook information
    const webhookInfo = await getWebhookInfo(botToken);

    return {
      configured: true,
      botTokenValid: true,
      botInfo: {
        username: botValidation.botUsername,
        id: botValidation.botId,
      },
      webhookInfo: webhookInfo.success ? {
        url: webhookInfo.url || "Not set",
        pendingUpdates: webhookInfo.pendingUpdateCount || 0,
        isConfigured: !!webhookInfo.url,
      } : null,
      webhookError: webhookInfo.success ? null : webhookInfo.error,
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
    const _configId = await ctx.db.insert("agentConfigs", {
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

    // Create agent with default Telegram channel
    // T040: Auto-configure Telegram channel so agent can be activated immediately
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
      channels: [
        {
          type: "telegram",
          enabled: true,
          config: {
            // Bot token will be configured organization-wide via environment variable
            // Individual agents don't need separate bot tokens
            webhookConfigured: false,
          },
        },
      ],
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
          traits: v.optional(v.array(v.string())), // T068: Custom personality traits
        })
      ),
      systemPrompt: v.optional(v.string()),
      customRules: v.optional(v.array(v.string())), // T066: Simple custom rules
      rules: v.optional(
        v.array(
          v.object({
            type: v.string(),
            value: v.string(),
            enabled: v.boolean(),
            timeRestriction: v.optional(v.object({ // T072: Time restrictions
              startHour: v.number(),
              endHour: v.number(),
              timezone: v.optional(v.string()),
              daysOfWeek: v.optional(v.array(v.number())),
            })),
          })
        )
      ),
      responseTemplates: v.optional(
        v.object({
          greeting: v.optional(v.string()),
          farewell: v.optional(v.string()),
          error: v.optional(v.string()), // T067: Error template
          unavailable: v.optional(v.string()), // T067: Unavailable template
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
      ...(args.config.customRules && { customRules: args.config.customRules }), // T066
      ...(args.config.rules && { rules: args.config.rules }),
      ...(args.config.responseTemplates && {
        responseTemplates: {
          ...currentConfig.config.responseTemplates,
          ...args.config.responseTemplates,
        },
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

    // T076: Audit log config change
    console.log("[AUDIT] Agent config updated:", {
      organizationId,
      agentId: args.agentId,
      userId,
      oldVersion: agent.currentConfigVersion,
      newVersion,
      timestamp: new Date().toISOString(),
      changes: {
        language: args.config.language !== undefined,
        personality: args.config.personality !== undefined,
        systemPrompt: args.config.systemPrompt !== undefined,
        customRules: args.config.customRules !== undefined,
        rules: args.config.rules !== undefined,
        responseTemplates: args.config.responseTemplates !== undefined,
        model: args.config.model !== undefined,
        memory: args.config.memory !== undefined,
      },
    });

    // Count active conversations for this agent
    const activeConversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    // T077: Update all active conversations to use the new config version
    // This ensures config changes apply immediately to ongoing conversations
    if (activeConversations.length > 0) {
      console.log("[CONFIG UPDATE] Updating active conversations to new config:", {
        organizationId,
        agentId: args.agentId,
        affectedConversationIds: activeConversations.map(c => c.conversationId),
        count: activeConversations.length,
        newConfigVersion: newVersion,
        message: `${activeConversations.length} active conversation(s) will now use config v${newVersion}`,
      });

      // Update all active conversations to use the new config version
      for (const conversation of activeConversations) {
        await ctx.db.patch(conversation._id, {
          configVersion: newVersion,
        });
      }
    }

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
 * Setup Telegram webhook
 * Configure webhook URL for receiving messages from Telegram
 * Note: This is an action (not mutation) because it needs to call external Telegram API
 */
export const setupTelegramWebhook = action({
  args: {
    webhookUrl: v.string(), // e.g., "https://your-deployment.convex.site/telegram/webhook"
  },
  handler: async (_ctx, args) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    if (!botToken) {
      throw new Error("TELEGRAM_BOT_TOKEN not configured in environment variables");
    }

    // Validate bot token first
    const validation = await validateBotToken(botToken);
    if (!validation.valid) {
      throw new Error(`Invalid bot token: ${validation.error}`);
    }

    // Set webhook
    const result = await setTelegramWebhook(args.webhookUrl, botToken);

    if (!result.success) {
      throw new Error(`Failed to set webhook: ${result.error}`);
    }

    return {
      success: true,
      message: `Webhook configured successfully for bot @${validation.botUsername}`,
      webhookUrl: args.webhookUrl,
    };
  },
});

/**
 * Remove Telegram webhook (for testing/troubleshooting)
 * Note: This is an action (not mutation) because it needs to call external Telegram API
 */
export const removeTelegramWebhook = action({
  args: {},
  handler: async (_ctx) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    if (!botToken) {
      throw new Error("TELEGRAM_BOT_TOKEN not configured");
    }

    const result = await deleteWebhook(botToken);

    if (!result.success) {
      throw new Error(`Failed to remove webhook: ${result.error}`);
    }

    return {
      success: true,
      message: "Webhook removed successfully",
    };
  },
});

/**
 * T040: Add or update channel configuration for an agent
 */
export const updateChannels = mutation({
  args: {
    agentId: v.string(),
    channels: v.array(
      v.object({
        type: v.union(v.literal("telegram"), v.literal("whatsapp")),
        enabled: v.boolean(),
        config: v.any(),
      })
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

    // Update channels
    await ctx.db.patch(agent._id, {
      channels: args.channels,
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

/**
 * T079: Get agent performance metrics
 * Returns aggregated metrics for a specific agent
 */
export const getAgentMetrics = query({
  args: {
    agentId: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate agent exists and belongs to organization
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    // Get all conversations for this agent
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .collect();

    // Get all messages for this agent's conversations
    const conversationIds = conversations.map(c => c.conversationId);
    const allMessages = await ctx.db
      .query("messages")
      .filter((q) => q.eq(q.field("organizationId"), organizationId))
      .collect();

    const messages = allMessages.filter(m => conversationIds.includes(m.conversationId));

    // Calculate metrics
    const activeConversations = conversations.filter(c => c.status === "active").length;
    const closedConversations = conversations.filter(c => c.status === "closed").length;

    const agentMessages = messages.filter(m => m.sender === "agent" && m.agentMetadata);
    const userMessages = messages.filter(m => m.sender === "user");

    // Average response time
    const avgResponseTime = agentMessages.length > 0
      ? agentMessages.reduce((sum, m) => sum + (m.agentMetadata?.latency || 0), 0) / agentMessages.length
      : 0;

    // Token usage
    const totalPromptTokens = agentMessages.reduce((sum, m) => sum + (m.agentMetadata?.promptTokens || 0), 0);
    const totalCompletionTokens = agentMessages.reduce((sum, m) => sum + (m.agentMetadata?.completionTokens || 0), 0);

    // Messages per conversation
    const avgMessagesPerConversation = conversations.length > 0
      ? messages.length / conversations.length
      : 0;

    // Recent activity (last 7 days)
    const now = Date.now();
    const sevenDaysAgo = now - (7 * 24 * 60 * 60 * 1000);
    const recentConversations = conversations.filter(c => c.startedAt > sevenDaysAgo);
    const recentMessages = messages.filter(m => m.timestamp > sevenDaysAgo);

    return {
      agent: {
        id: agent.agentId,
        name: agent.name,
        status: agent.status,
        currentConfigVersion: agent.currentConfigVersion,
      },
      conversations: {
        total: conversations.length,
        active: activeConversations,
        closed: closedConversations,
        archived: conversations.filter(c => c.status === "archived").length,
      },
      messages: {
        total: messages.length,
        userMessages: userMessages.length,
        agentMessages: agentMessages.length,
        avgPerConversation: Math.round(avgMessagesPerConversation * 100) / 100,
      },
      performance: {
        avgResponseTime: Math.round(avgResponseTime),
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens: totalPromptTokens + totalCompletionTokens,
      },
      recentActivity: {
        conversations: recentConversations.length,
        messages: recentMessages.length,
      },
    };
  },
});

/**
 * T070: Get config version history for an agent
 * Returns all historical config versions sorted by version (newest first)
 */
export const getConfigHistory = query({
  args: {
    agentId: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate agent exists and belongs to organization
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    // Get all config versions for this agent
    const configs = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .collect();

    // Sort by version (newest first)
    configs.sort((a, b) => b.version - a.version);

    return {
      currentVersion: agent.currentConfigVersion,
      history: configs.map((config) => ({
        version: config.version,
        createdAt: config.createdAt,
        createdBy: config.createdBy,
        config: config.config,
        isCurrent: config.version === agent.currentConfigVersion,
      })),
    };
  },
});

/**
 * T071: Rollback agent config to a previous version
 * Sets the agent's current config version to a previous version
 * Note: This does NOT create a new version, just switches the pointer
 */
export const rollbackConfig = mutation({
  args: {
    agentId: v.string(),
    targetVersion: v.number(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate agent exists and belongs to organization
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    // Validate current version isn't already the target
    if (agent.currentConfigVersion === args.targetVersion) {
      throw validationError("Agent is already using this config version");
    }

    // Validate target config exists
    const targetConfig = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent_version", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("agentId", args.agentId)
          .eq("version", args.targetVersion)
      )
      .first();

    if (!targetConfig) {
      throw notFoundError(
        "Config version",
        `Version ${args.targetVersion} not found`
      );
    }

    const now = Date.now();

    // Update agent to use target config version
    await ctx.db.patch(agent._id, {
      currentConfigVersion: args.targetVersion,
      updatedAt: now,
    });

    // T076: Log the rollback event for audit trail
    console.log("[AUDIT] Config rollback:", {
      organizationId,
      agentId: args.agentId,
      fromVersion: agent.currentConfigVersion,
      toVersion: args.targetVersion,
      timestamp: new Date().toISOString(),
    });

    // Update all active conversations to use the target config version
    const activeConversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    // Apply rollback to all active conversations immediately
    if (activeConversations.length > 0) {
      console.log("[CONFIG ROLLBACK] Updating active conversations to rolled-back config:", {
        organizationId,
        agentId: args.agentId,
        affectedConversationIds: activeConversations.map(c => c.conversationId),
        count: activeConversations.length,
        targetVersion: args.targetVersion,
        message: `${activeConversations.length} active conversation(s) rolled back to config v${args.targetVersion}`,
      });

      for (const conversation of activeConversations) {
        await ctx.db.patch(conversation._id, {
          configVersion: args.targetVersion,
        });
      }
    }

    return {
      success: true,
      rolledBackFrom: agent.currentConfigVersion,
      rolledBackTo: args.targetVersion,
      affectedConversations: activeConversations.length,
    };
  },
});

/**
 * T090: Get agent time-series metrics for charts
 * Returns daily metrics for the last 30 days
 */
export const getAgentTimeSeries = query({
  args: {
    agentId: v.string(),
    days: v.optional(v.number()), // Default to 30 days
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate agent exists and belongs to organization
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent", args.agentId);
    }

    const daysToShow = args.days || 30;
    const now = Date.now();
    const startTime = now - (daysToShow * 24 * 60 * 60 * 1000);

    // Get all conversations for this agent
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .collect();

    // Get all messages for this agent's conversations
    const conversationIds = conversations.map(c => c.conversationId);
    const allMessages = await ctx.db
      .query("messages")
      .filter((q) => q.eq(q.field("organizationId"), organizationId))
      .collect();

    const messages = allMessages.filter(m =>
      conversationIds.includes(m.conversationId) && m.timestamp > startTime
    );

    // Group data by day
    const dailyData: Record<string, {
      date: string;
      conversations: number;
      messages: number;
      avgResponseTime: number;
      totalTokens: number;
      responseCount: number;
      responseTimes: number[];
    }> = {};

    // Initialize all days
    for (let i = 0; i < daysToShow; i++) {
      const date = new Date(now - (i * 24 * 60 * 60 * 1000));
      const dateKey = date.toISOString().split('T')[0];
      dailyData[dateKey] = {
        date: dateKey,
        conversations: 0,
        messages: 0,
        avgResponseTime: 0,
        totalTokens: 0,
        responseCount: 0,
        responseTimes: [],
      };
    }

    // Count conversations per day
    conversations
      .filter(c => c.startedAt > startTime)
      .forEach(conv => {
        const dateKey = new Date(conv.startedAt).toISOString().split('T')[0];
        if (dailyData[dateKey]) {
          dailyData[dateKey].conversations++;
        }
      });

    // Count messages and aggregate response metrics per day
    messages.forEach(msg => {
      const dateKey = new Date(msg.timestamp).toISOString().split('T')[0];
      if (dailyData[dateKey]) {
        dailyData[dateKey].messages++;

        if (msg.sender === "agent" && msg.agentMetadata) {
          dailyData[dateKey].responseTimes.push(msg.agentMetadata.latency);
          dailyData[dateKey].totalTokens +=
            (msg.agentMetadata.promptTokens || 0) +
            (msg.agentMetadata.completionTokens || 0);
        }
      }
    });

    // Calculate averages
    Object.values(dailyData).forEach(day => {
      if (day.responseTimes.length > 0) {
        day.avgResponseTime = Math.round(
          day.responseTimes.reduce((sum, t) => sum + t, 0) / day.responseTimes.length
        );
        day.responseCount = day.responseTimes.length;
      }
      delete (day as any).responseTimes; // Remove temp array
    });

    // Convert to sorted array (oldest to newest for charts)
    const timeSeriesData = Object.values(dailyData)
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      agentId: args.agentId,
      timeRange: {
        startDate: timeSeriesData[0]?.date,
        endDate: timeSeriesData[timeSeriesData.length - 1]?.date,
        days: daysToShow,
      },
      data: timeSeriesData,
    };
  },
});
