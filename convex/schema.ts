import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Convex Schema for AI Agent Platform Core
 *
 * Multi-tenant architecture with organizationId as primary partition key.
 * All queries MUST filter by organizationId to enforce data isolation.
 *
 * Authentication is handled by Clerk.
 */
export default defineSchema({


  // ============================================================================
  // ORGANIZATIONS
  // ============================================================================
  organizations: defineTable({
    organizationId: v.string(), // WorkOS organization ID (primary key)
    name: v.string(), // Organization display name
    createdAt: v.number(), // Timestamp
    settings: v.object({
      defaultLanguage: v.optional(v.string()), // Default language for agents
      retentionDays: v.number(), // Conversation retention period (default: 90)
    }),
  }).index("by_org_id", ["organizationId"]),

  // ============================================================================
  // USERS
  // ============================================================================
  users: defineTable({
    clerkId: v.optional(v.string()), // Clerk user ID (optional for migration)
    userId: v.string(), // Legacy field or Clerk ID
    organizationId: v.string(), // Tenant boundary
    email: v.string(),
    name: v.string(),
    role: v.union(v.literal("admin"), v.literal("member")),
    createdAt: v.number(),
    lastLoginAt: v.number(),
  })
    .index("by_organization", ["organizationId"])
    .index("by_user_id", ["userId"]),

  // ============================================================================
  // AGENTS
  // ============================================================================
  agents: defineTable({
    organizationId: v.string(), // Tenant boundary
    agentId: v.string(), // Unique within organization
    name: v.string(), // Display name (e.g., "Support Bot")
    description: v.optional(v.string()),
    type: v.union(
      v.literal("support"),
      v.literal("sales"),
      v.literal("orders"),
      v.literal("general")
    ),
    status: v.union(
      v.literal("draft"), // Being configured
      v.literal("active"), // Deployed and accepting conversations
      v.literal("inactive") // Deactivated (preserves history)
    ),
    createdBy: v.string(), // User ID who created agent
    createdAt: v.number(),
    updatedAt: v.number(),

    // Current configuration reference
    currentConfigVersion: v.number(), // Points to agentConfigs table

    // Messaging platform config
    channels: v.array(
      v.object({
        type: v.union(v.literal("telegram"), v.literal("whatsapp")),
        enabled: v.boolean(),
        config: v.any(), // Channel-specific config (bot token, etc.)
      })
    ),

    // Metrics (denormalized for dashboard performance)
    metrics: v.object({
      totalConversations: v.number(),
      avgResponseTime: v.number(), // Milliseconds
      lastConversationAt: v.optional(v.number()),
    }),
  })
    .index("by_organization", ["organizationId"])
    .index("by_organization_status", ["organizationId", "status"])
    .index("by_agent_id", ["organizationId", "agentId"]),

  // ============================================================================
  // AGENT CONFIGURATIONS (Versioned)
  // ============================================================================
  agentConfigs: defineTable({
    organizationId: v.string(), // Tenant boundary
    agentId: v.string(), // Parent agent
    version: v.number(), // Incremental version number
    createdAt: v.number(),
    createdBy: v.string(), // User ID who created this version

    // Agent behavior configuration
    config: v.object({
      language: v.string(), // ISO code: "en", "es", etc.
      personality: v.object({
        tone: v.union(v.literal("formal"), v.literal("casual")),
        verbosity: v.union(v.literal("concise"), v.literal("detailed")),
        traits: v.optional(v.array(v.string())), // T068: Custom personality traits
      }),
      systemPrompt: v.string(), // Base system prompt for LangChain
      customRules: v.optional(v.array(v.string())), // T066: Simple custom business rules
      rules: v.array(
        v.object({
          type: v.string(), // "business_hours", "custom_rule", etc.
          value: v.string(), // Rule-specific data
          enabled: v.boolean(),
          timeRestriction: v.optional(v.object({ // T072: Time restrictions for rules
            startHour: v.number(),
            endHour: v.number(),
            timezone: v.optional(v.string()),
            daysOfWeek: v.optional(v.array(v.number())),
          })),
        })
      ),
      responseTemplates: v.object({
        greeting: v.optional(v.string()),
        farewell: v.optional(v.string()),
        error: v.optional(v.string()), // T067: Error template
        unavailable: v.optional(v.string()), // T067: Unavailable template
        fallback: v.optional(v.string()),
      }),
      allowedActions: v.array(v.string()), // ["answer_questions", "take_orders"]

      // AI model settings (via OpenRouter)
      model: v.object({
        modelName: v.string(), // OpenRouter format: "openai/gpt-4", "anthropic/claude-3-sonnet"
        temperature: v.number(), // 0.0-1.0
        maxTokens: v.number(),
      }),

      // Memory settings
      memory: v.object({
        contextWindowSize: v.number(), // Number of messages to include (default: 10)
        summarization: v.boolean(), // Future: auto-summarize long conversations
      }),
    }),
  })
    .index("by_agent", ["organizationId", "agentId"])
    .index("by_agent_version", ["organizationId", "agentId", "version"]),

  // ============================================================================
  // CONVERSATIONS
  // ============================================================================
  conversations: defineTable({
    organizationId: v.string(), // Tenant boundary
    conversationId: v.string(), // Unique conversation ID
    agentId: v.string(), // Which agent handled this

    // Customer identification (channel-specific)
    customerId: v.string(), // Platform user ID (e.g., Telegram user ID)
    channelType: v.union(v.literal("telegram"), v.literal("whatsapp")),
    channelMetadata: v.any(), // Channel-specific data (username, phone, etc.)

    // Conversation state
    status: v.union(
      v.literal("active"), // Ongoing conversation
      v.literal("closed"), // User ended conversation
      v.literal("archived") // Older than retention period (soft delete)
    ),

    // Configuration snapshot
    configVersion: v.number(), // Which AgentConfig version was used

    // Timestamps
    startedAt: v.number(),
    lastMessageAt: v.number(),
    closedAt: v.optional(v.number()),

    // Metrics
    messageCount: v.number(),
    avgResponseTime: v.number(), // Average AI response time in ms
  })
    .index("by_organization_agent", ["organizationId", "agentId"])
    .index("by_organization_customer", ["organizationId", "customerId"])
    .index("by_conversation_id", ["organizationId", "conversationId"])
    .index("by_status", ["organizationId", "status"])
    .index("by_last_message", ["organizationId", "lastMessageAt"]),

  // ============================================================================
  // MESSAGES
  // ============================================================================
  messages: defineTable({
    organizationId: v.string(), // Tenant boundary
    conversationId: v.string(), // Parent conversation
    messageId: v.string(), // Unique message ID

    // Message content
    sender: v.union(v.literal("user"), v.literal("agent")),
    content: v.string(), // Message text
    timestamp: v.number(),

    // Agent response metadata (only for sender="agent")
    agentMetadata: v.optional(
      v.object({
        modelUsed: v.string(), // "gpt-4", "claude-3-opus"
        promptTokens: v.number(),
        completionTokens: v.number(),
        latency: v.number(), // Response time in ms
        langsmithTraceId: v.optional(v.string()), // Link to LangSmith trace
      })
    ),

    // Delivery status (for agent messages sent to channels)
    deliveryStatus: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("sent"),
        v.literal("failed")
      )
    ),
    deliveryError: v.optional(v.string()),
  })
    .index("by_conversation", ["organizationId", "conversationId", "timestamp"])
    .index("by_message_id", ["organizationId", "messageId"]),
});
