/**
 * Convex Conversation Functions
 *
 * Queries and mutations for conversation management.
 * All functions enforce multi-tenant isolation via requireAuth().
 *
 * Phase 5: User Story 2 - End-User Conversations
 */

import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { requireAuth } from "./auth";
import {
  notFoundError,
  validateRequired,
  validateStringLength,
} from "./lib/errors";
 

// ============================================================================
// QUERIES
// ============================================================================

/**
 * T044: List conversations for agent or customer
 * Supports filtering by agent, customer, status, and date range
 * Includes pagination support
 */
export const list = query({
  args: {
    agentId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("active"),
        v.literal("closed"),
        v.literal("archived")
      )
    ),
    dateFrom: v.optional(v.number()),
    dateTo: v.optional(v.number()),
    limit: v.optional(v.number()), // Default 50, max 200
    cursor: v.optional(v.string()), // Pagination cursor (not implemented yet)
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    const limit = Math.min(args.limit || 50, 200);

    // Build query with filters
    let conversationsQuery = ctx.db
      .query("conversations")
      .withIndex("by_organization_agent", (q) =>
        q.eq("organizationId", organizationId)
      );

    // Apply agentId filter if provided
    if (args.agentId !== undefined) {
      const agentId = args.agentId;
      conversationsQuery = ctx.db
        .query("conversations")
        .withIndex("by_organization_agent", (q) =>
          q.eq("organizationId", organizationId).eq("agentId", agentId)
        );
    }

    // Apply customerId filter if provided
    if (args.customerId !== undefined) {
      const customerId = args.customerId;
      conversationsQuery = ctx.db
        .query("conversations")
        .withIndex("by_organization_customer", (q) =>
          q.eq("organizationId", organizationId).eq("customerId", customerId)
        );
    }

    let conversations = await conversationsQuery.collect();

    // Apply status filter (after query since we can't use it in compound index)
    if (args.status) {
      conversations = conversations.filter((c) => c.status === args.status);
    }

    // Apply date range filters
    if (args.dateFrom) {
      conversations = conversations.filter((c) => c.lastMessageAt >= args.dateFrom!);
    }
    if (args.dateTo) {
      conversations = conversations.filter((c) => c.lastMessageAt <= args.dateTo!);
    }

    // Sort by lastMessageAt descending (most recent first)
    conversations.sort((a, b) => b.lastMessageAt - a.lastMessageAt);

    // Apply limit
    const limitedConversations = conversations.slice(0, limit);

    // Denormalize agent name for display
    const conversationsWithAgentName = await Promise.all(
      limitedConversations.map(async (conversation) => {
        const agent = await ctx.db
          .query("agents")
          .withIndex("by_agent_id", (q) =>
            q.eq("organizationId", organizationId).eq("agentId", conversation.agentId)
          )
          .first();

        return {
          ...conversation,
          agentName: agent?.name || "Unknown Agent",
        };
      })
    );

    return {
      conversations: conversationsWithAgentName,
      hasMore: conversations.length > limit,
      nextCursor: undefined, // TODO: Implement cursor-based pagination
    };
  },
});

/**
 * T045: Get conversation details with full message history
 */
export const get = query({
  args: {
    conversationId: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate required fields
    validateRequired({ conversationId: args.conversationId }, ["conversationId"]);

    // Query conversation with organizationId filter
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_conversation_id", (q) =>
        q.eq("organizationId", organizationId).eq("conversationId", args.conversationId)
      )
      .first();

    if (!conversation) {
      throw notFoundError("Conversation not found");
    }

    // Get all messages for this conversation
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("organizationId", organizationId).eq("conversationId", args.conversationId)
      )
      .collect();

    // Sort messages by timestamp (oldest first)
    messages.sort((a, b) => a.timestamp - b.timestamp);

    // Get agent details
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", conversation.agentId)
      )
      .first();

    return {
      conversation,
      messages,
      agent: agent
        ? {
            agentId: agent.agentId,
            name: agent.name,
          }
        : {
            agentId: conversation.agentId,
            name: "Unknown Agent",
          },
    };
  },
});

// ============================================================================
// MUTATIONS
// ============================================================================

/**
 * Internal mutation for creating conversations from webhooks (no auth required)
 * Used by Telegram/WhatsApp webhooks that don't have user sessions
 */
export const createFromWebhook = internalMutation({
  args: {
    organizationId: v.string(),
    agentId: v.string(),
    customerId: v.string(),
    channelType: v.union(v.literal("telegram"), v.literal("whatsapp")),
    channelMetadata: v.any(),
    initialMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = args;

    // Validate required fields
    validateRequired({
      agentId: args.agentId,
      customerId: args.customerId,
      initialMessage: args.initialMessage,
    }, ["agentId", "customerId", "initialMessage"]);
    validateStringLength(args.initialMessage, "initialMessage", 1, 4000);

    // Verify agent exists and belongs to organization
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent not found");
    }

    // Check if active conversation already exists for this customer+agent
    const existingConversation = await ctx.db
      .query("conversations")
      .withIndex("by_organization_customer", (q) =>
        q.eq("organizationId", organizationId).eq("customerId", args.customerId)
      )
      .filter((q) =>
        q.and(
          q.eq(q.field("agentId"), args.agentId),
          q.eq(q.field("status"), "active")
        )
      )
      .first();

    // If conversation exists, reuse it
    if (existingConversation) {
      return {
        conversationId: existingConversation.conversationId,
        messageId: "",
        isNew: false,
      };
    }

    // Generate unique conversation ID
    const now = Date.now();
    const conversationId = `conv_${organizationId}_${args.agentId}_${args.customerId}_${now}`;

    // Create conversation
    await ctx.db.insert("conversations", {
      organizationId,
      conversationId,
      agentId: args.agentId,
      customerId: args.customerId,
      channelType: args.channelType,
      channelMetadata: args.channelMetadata,
      status: "active",
      configVersion: agent.currentConfigVersion,
      startedAt: now,
      lastMessageAt: now,
      messageCount: 0,
      avgResponseTime: 0,
    });

    return {
      conversationId,
      messageId: "",
      isNew: true,
    };
  },
});

/**
 * T046: Create new conversation
 * Called when end-user initiates conversation via messaging platform
 */
export const create = mutation({
  args: {
    agentId: v.string(),
    customerId: v.string(),
    channelType: v.union(v.literal("telegram"), v.literal("whatsapp")),
    channelMetadata: v.any(),
    initialMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate required fields
    validateRequired({
      agentId: args.agentId,
      customerId: args.customerId,
      initialMessage: args.initialMessage,
    }, ["agentId", "customerId", "initialMessage"]);
    validateStringLength(args.initialMessage, "initialMessage", 1, 4000);

    // Verify agent exists and belongs to organization
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", args.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent not found");
    }

    // Check if active conversation already exists for this customer+agent
    const existingConversation = await ctx.db
      .query("conversations")
      .withIndex("by_organization_customer", (q) =>
        q.eq("organizationId", organizationId).eq("customerId", args.customerId)
      )
      .filter((q) =>
        q.and(
          q.eq(q.field("agentId"), args.agentId),
          q.eq(q.field("status"), "active")
        )
      )
      .first();

    // If conversation exists, reuse it
    if (existingConversation) {
      return {
        conversationId: existingConversation.conversationId,
        messageId: "", // Will be created separately
        isNew: false,
      };
    }

    // Generate unique conversation ID
    const now = Date.now();
    const conversationId = `conv_${organizationId}_${args.agentId}_${args.customerId}_${now}`;

    // Create conversation
    await ctx.db.insert("conversations", {
      organizationId,
      conversationId,
      agentId: args.agentId,
      customerId: args.customerId,
      channelType: args.channelType,
      channelMetadata: args.channelMetadata,
      status: "active",
      configVersion: agent.currentConfigVersion,
      startedAt: now,
      lastMessageAt: now,
      messageCount: 0, // Will be incremented when first message is created
      avgResponseTime: 0,
    });

    return {
      conversationId,
      messageId: "", // Will be created by messages.create
      isNew: true,
    };
  },
});

/**
 * T047: Close conversation
 * Mark conversation as closed (user ends conversation)
 */
export const close = mutation({
  args: {
    conversationId: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate required fields
    validateRequired({ conversationId: args.conversationId }, ["conversationId"]);

    // Query conversation
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_conversation_id", (q) =>
        q.eq("organizationId", organizationId).eq("conversationId", args.conversationId)
      )
      .first();

    if (!conversation) {
      throw notFoundError("Conversation not found");
    }

    // Update conversation status
    await ctx.db.patch(conversation._id, {
      status: "closed",
      closedAt: Date.now(),
    });

    return { success: true };
  },
});
