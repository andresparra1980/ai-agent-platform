/**
 * Convex Message Functions
 *
 * Mutations for message creation and AI response generation.
 * All functions enforce multi-tenant isolation via requireAuth().
 *
 * Phase 5: User Story 2 - Message handling and AI responses
 */

import { v } from "convex/values";
import { mutation, internalMutation, internalQuery } from "./_generated/server";
import { requireAuth } from "./auth";
import {
  notFoundError,
  validationError,
  validateRequired,
  validateStringLength,
} from "./lib/errors";
import { generateResponse } from "./langchain/orchestrator";
import { loadConversationContext, validateContextWindowSize } from "./langchain/memory";
import { loadAgentConfig } from "./langchain/config_loader";

// ============================================================================
// MUTATIONS
// ============================================================================

/**
 * Internal mutation for creating messages from webhooks (no auth required)
 */
export const createFromWebhook = internalMutation({
  args: {
    organizationId: v.string(),
    conversationId: v.string(),
    content: v.string(),
    timestamp: v.number(),
  },
  handler: async (ctx, args) => {
    // Validate required fields
    validateRequired({
      conversationId: args.conversationId,
      content: args.content,
    }, ["conversationId", "content"]);
    validateStringLength(args.content, "content", 1, 4000);

    // Query conversation
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_conversation_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("conversationId", args.conversationId)
      )
      .first();

    if (!conversation) {
      throw notFoundError("Conversation not found");
    }

    // Generate unique message ID
    const messageId = `msg_${args.conversationId}_${args.timestamp}`;

    // Create user message
    await ctx.db.insert("messages", {
      organizationId: args.organizationId,
      conversationId: args.conversationId,
      messageId,
      sender: "user",
      content: args.content,
      timestamp: args.timestamp,
    });

    // Update conversation metadata
    await ctx.db.patch(conversation._id, {
      lastMessageAt: args.timestamp,
      messageCount: conversation.messageCount + 1,
      status: conversation.status === "closed" ? "active" : conversation.status,
      closedAt: undefined,
    });

    return { messageId };
  },
});

// NOTE: sendAgentResponseFromWebhook action moved to messages_actions.ts
// This is because it needs "use node" directive to use LangSmith tracing

/**
 * T048: Create user message
 * Add user message to conversation (called by Telegram webhook)
 */
export const create = mutation({
  args: {
    conversationId: v.string(),
    content: v.string(),
    timestamp: v.number(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate required fields
    validateRequired({
      conversationId: args.conversationId,
      content: args.content,
    }, ["conversationId", "content"]);
    validateStringLength(args.content, "content", 1, 4000);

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

    // Generate unique message ID
    const messageId = `msg_${args.conversationId}_${args.timestamp}`;

    // Create user message
    await ctx.db.insert("messages", {
      organizationId,
      conversationId: args.conversationId,
      messageId,
      sender: "user",
      content: args.content,
      timestamp: args.timestamp,
    });

    // Update conversation metadata
    await ctx.db.patch(conversation._id, {
      lastMessageAt: args.timestamp,
      messageCount: conversation.messageCount + 1,
      // If conversation was closed, reopen it
      status: conversation.status === "closed" ? "active" : conversation.status,
      closedAt: undefined,
    });

    return { messageId };
  },
});

/**
 * T049: Generate AI response and send to customer
 * This is the core AI orchestration function
 *
 * NOTE: This function will be fully implemented when we add LangChain integration (T050-T052)
 * For now, it's a placeholder that returns a mock response
 */
export const sendAgentResponse = mutation({
  args: {
    conversationId: v.string(),
    userMessageId: v.string(),
  },
  handler: async (ctx, args) => {
    const { organizationId } = await requireAuth(ctx);

    // Validate required fields
    validateRequired({
      conversationId: args.conversationId,
      userMessageId: args.userMessageId,
    }, ["conversationId", "userMessageId"]);

    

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

    // Get agent and config
    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", organizationId).eq("agentId", conversation.agentId)
      )
      .first();

    if (!agent) {
      throw notFoundError("Agent not found");
    }

    const config = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent_version", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("agentId", conversation.agentId)
          .eq("version", conversation.configVersion)
      )
      .first();

    if (!config) {
      throw notFoundError("Agent configuration not found");
    }

    // Get recent messages for context (contextWindowSize from config)
    const contextWindowSize = validateContextWindowSize(
      config.config.memory.contextWindowSize || 10
    );
    const allMessages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("organizationId", organizationId).eq("conversationId", args.conversationId)
      )
      .collect();

    // Sort by timestamp (oldest first for context)
    allMessages.sort((a, b) => a.timestamp - b.timestamp);

    // Load conversation context
    const conversationHistory = loadConversationContext(allMessages, contextWindowSize);

    // Get the latest user message
    const latestUserMessage = conversationHistory.find((msg) => msg.sender === "user")?.content;
    if (!latestUserMessage) {
      throw validationError("No user message found in conversation");
    }

    // Load agent config for LangChain
    const orchestratorConfig = loadAgentConfig(config);

    // Generate AI response using LangChain
    const aiResult = await generateResponse(
      orchestratorConfig,
      conversationHistory.slice(0, -1), // Exclude latest message (it's passed separately)
      latestUserMessage
    );

    const responseTime = Date.now();

    // Generate unique message ID for agent response
    const agentMessageId = `msg_${args.conversationId}_${responseTime}_agent`;

    // Create agent response message
    await ctx.db.insert("messages", {
      organizationId,
      conversationId: args.conversationId,
      messageId: agentMessageId,
      sender: "agent",
      content: aiResult.response,
      timestamp: responseTime,
      agentMetadata: {
        modelUsed: aiResult.modelUsed,
        promptTokens: aiResult.promptTokens,
        completionTokens: aiResult.completionTokens,
        latency: aiResult.latency,
        langsmithTraceId: aiResult.langsmithTraceId, // TODO: Add LangSmith trace ID in T057
      },
      deliveryStatus: "pending", // Will be updated after channel delivery
    });

    const latency = aiResult.latency;

    // Update conversation metrics
    const newAvgResponseTime =
      conversation.avgResponseTime === 0
        ? latency
        : (conversation.avgResponseTime * (conversation.messageCount - 1) + latency) /
          conversation.messageCount;

    await ctx.db.patch(conversation._id, {
      lastMessageAt: responseTime,
      messageCount: conversation.messageCount + 1,
      avgResponseTime: newAvgResponseTime,
    });

    // TODO (T054): Send message via channel adapter (Telegram, WhatsApp)
    // For now, mark as sent
    const messageDoc = await ctx.db
      .query("messages")
      .withIndex("by_message_id", (q) =>
        q.eq("organizationId", organizationId).eq("messageId", agentMessageId)
      )
      .first();

    if (messageDoc) {
      await ctx.db.patch(messageDoc._id, {
        deliveryStatus: "sent",
      });
    }

    return {
      agentMessageId,
      langsmithTraceId: undefined, // TODO: Return LangSmith trace ID
      latency,
    };
  },
});

/**
 * Internal mutation to update message delivery status
 * Called after sending message via channel (Telegram, WhatsApp)
 */
export const updateDeliveryStatus = internalMutation({
  args: {
    messageId: v.string(),
    organizationId: v.string(),
    status: v.union(v.literal("pending"), v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const message = await ctx.db
      .query("messages")
      .withIndex("by_message_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("messageId", args.messageId)
      )
      .first();

    if (!message) {
      console.error(`Message ${args.messageId} not found for delivery status update`);
      return;
    }

    await ctx.db.patch(message._id, {
      deliveryStatus: args.status,
      deliveryError: args.error,
    });
  },
});

// ============================================================================
// INTERNAL HELPERS FOR ACTIONS
// ============================================================================

/**
 * Internal query to fetch all data needed for AI generation
 * Used by sendAgentResponseFromWebhook action
 */
export const getConversationForAI = internalQuery({
  args: {
    organizationId: v.string(),
    conversationId: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_conversation_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("conversationId", args.conversationId)
      )
      .first();

    if (!conversation) {
      return null;
    }

    const agent = await ctx.db
      .query("agents")
      .withIndex("by_agent_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("agentId", conversation.agentId)
      )
      .first();

    if (!agent) {
      return null;
    }

    const config = await ctx.db
      .query("agentConfigs")
      .withIndex("by_agent_version", (q) =>
        q
          .eq("organizationId", args.organizationId)
          .eq("agentId", conversation.agentId)
          .eq("version", conversation.configVersion)
      )
      .first();

    if (!config) {
      return null;
    }

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("organizationId", args.organizationId).eq("conversationId", args.conversationId)
      )
      .collect();

    return {
      conversation: {
        _id: conversation._id,
        conversationId: conversation.conversationId,
        agentId: conversation.agentId,
        avgResponseTime: conversation.avgResponseTime,
        messageCount: conversation.messageCount,
      },
      agent: {
        agentId: agent.agentId,
        name: agent.name,
      },
      config,
      messages: messages.map((msg) => ({
        sender: msg.sender,
        content: msg.content,
        timestamp: msg.timestamp,
      })),
    };
  },
});

/**
 * Internal mutation to save AI response and update conversation
 * Used by sendAgentResponseFromWebhook action
 */
export const saveAgentResponse = internalMutation({
  args: {
    organizationId: v.string(),
    conversationId: v.string(),
    agentMessageId: v.string(),
    content: v.string(),
    timestamp: v.number(),
    modelUsed: v.string(),
    promptTokens: v.number(),
    completionTokens: v.number(),
    latency: v.number(),
    langsmithTraceId: v.optional(v.string()),
    avgResponseTime: v.number(),
    messageCount: v.number(),
  },
  handler: async (ctx, args) => {
    // Create agent response message
    await ctx.db.insert("messages", {
      organizationId: args.organizationId,
      conversationId: args.conversationId,
      messageId: args.agentMessageId,
      sender: "agent",
      content: args.content,
      timestamp: args.timestamp,
      agentMetadata: {
        modelUsed: args.modelUsed,
        promptTokens: args.promptTokens,
        completionTokens: args.completionTokens,
        latency: args.latency,
        langsmithTraceId: args.langsmithTraceId,
      },
      deliveryStatus: "pending",
    });

    // Update conversation metrics
    const newAvgResponseTime =
      args.avgResponseTime === 0
        ? args.latency
        : (args.avgResponseTime * (args.messageCount - 1) + args.latency) / args.messageCount;

    const conversation = await ctx.db
      .query("conversations")
      .withIndex("by_conversation_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("conversationId", args.conversationId)
      )
      .first();

    if (conversation) {
      await ctx.db.patch(conversation._id, {
        lastMessageAt: args.timestamp,
        messageCount: args.messageCount + 1,
        avgResponseTime: newAvgResponseTime,
      });
    }

    // Mark as sent (delivery will be updated after channel send)
    const messageDoc = await ctx.db
      .query("messages")
      .withIndex("by_message_id", (q) =>
        q.eq("organizationId", args.organizationId).eq("messageId", args.agentMessageId)
      )
      .first();

    if (messageDoc) {
      await ctx.db.patch(messageDoc._id, {
        deliveryStatus: "sent",
      });
    }
  },
});
