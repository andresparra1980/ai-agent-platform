# Data Model: AI Agent Platform Core

**Feature**: AI Agent Platform Core (001-as-per-the)
**Date**: 2025-10-07
**Source**: Entities extracted from spec.md and research.md
**Database**: Convex (serverless document database with indexes)

## Overview

The data model enforces multi-tenant isolation with `organizationId` as the primary partition key for all tables. Each entity supports the agent lifecycle (create, configure, deploy, monitor) and conversation management with persistent memory.

## Entities

### 1. Organization

**Purpose**: Tenant boundary for multi-tenant SaaS; maps to WorkOS organization

**Convex Schema**:
```typescript
organizations: defineTable({
  organizationId: v.string(),        // WorkOS organization ID (primary key)
  name: v.string(),                  // Organization display name
  createdAt: v.number(),             // Timestamp
  settings: v.object({               // Org-level settings
    defaultLanguage: v.optional(v.string()),
    retentionDays: v.number(),       // Default: 90
  }),
}).index("by_org_id", ["organizationId"])
```

**Relationships**:
- Has many: Agents, Users

**Validation Rules**:
- `organizationId` must match WorkOS org ID from session
- `retentionDays` must be >= 1

**State Transitions**: None (organizations don't have lifecycle states)

---

### 2. User

**Purpose**: Agent creators/administrators who belong to an organization

**Convex Schema**:
```typescript
users: defineTable({
  userId: v.string(),                // WorkOS user ID (primary key)
  organizationId: v.string(),        // Tenant boundary
  email: v.string(),
  name: v.string(),
  role: v.union(
    v.literal("admin"),
    v.literal("member")
  ),
  createdAt: v.number(),
  lastLoginAt: v.number(),
})
  .index("by_organization", ["organizationId"])
  .index("by_user_id", ["userId"])
```

**Relationships**:
- Belongs to: Organization
- Creates: Agents

**Validation Rules**:
- `email` must be valid email format
- `role` determines permissions (admin can delete agents, member can only create/edit)

**State Transitions**: None

---

### 3. Agent

**Purpose**: AI agent created by users to handle conversations; core entity of the platform

**Convex Schema**:
```typescript
agents: defineTable({
  organizationId: v.string(),        // Tenant boundary
  agentId: v.string(),               // Unique within organization
  name: v.string(),                  // Display name (e.g., "Support Bot")
  description: v.optional(v.string()),
  type: v.union(                     // Agent purpose
    v.literal("support"),
    v.literal("sales"),
    v.literal("orders"),
    v.literal("general")
  ),
  status: v.union(                   // Agent lifecycle state
    v.literal("draft"),              // Being configured
    v.literal("active"),             // Deployed and accepting conversations
    v.literal("inactive")            // Deactivated (preserves history)
  ),
  createdBy: v.string(),             // User ID who created agent
  createdAt: v.number(),
  updatedAt: v.number(),

  // Current configuration reference
  currentConfigVersion: v.number(),  // Points to agentConfigs table

  // Messaging platform config
  channels: v.array(v.object({
    type: v.union(v.literal("telegram"), v.literal("whatsapp")),
    enabled: v.boolean(),
    config: v.any(),                 // Channel-specific config (bot token, etc.)
  })),

  // Metrics (denormalized for dashboard performance)
  metrics: v.object({
    totalConversations: v.number(),
    avgResponseTime: v.number(),     // Milliseconds
    lastConversationAt: v.optional(v.number()),
  }),
})
  .index("by_organization", ["organizationId"])
  .index("by_organization_status", ["organizationId", "status"])
  .index("by_agent_id", ["organizationId", "agentId"])
```

**Relationships**:
- Belongs to: Organization
- Created by: User
- Has many: AgentConfig (versions), Conversations

**Validation Rules**:
- `agentId` unique within `organizationId`
- `name` length 1-100 characters
- At least one channel must be enabled for status="active"
- `currentConfigVersion` must reference existing AgentConfig

**State Transitions**:
```
draft → active (when agent has valid config and enabled channel)
active → inactive (user deactivates)
inactive → active (user reactivates)
draft → inactive (user abandons setup)
```

---

### 4. AgentConfig

**Purpose**: Versioned configuration defining agent behavior (language, personality, rules)

**Convex Schema**:
```typescript
agentConfigs: defineTable({
  organizationId: v.string(),        // Tenant boundary
  agentId: v.string(),               // Parent agent
  version: v.number(),               // Incremental version number
  createdAt: v.number(),
  createdBy: v.string(),             // User ID who created this version

  // Agent behavior configuration
  config: v.object({
    language: v.string(),            // ISO code: "en", "es", etc.
    personality: v.object({
      tone: v.union(v.literal("formal"), v.literal("casual")),
      verbosity: v.union(v.literal("concise"), v.literal("detailed")),
    }),
    systemPrompt: v.string(),        // Base system prompt for LangChain
    rules: v.array(v.object({        // Business rules
      type: v.string(),              // "business_hours", "custom_rule", etc.
      value: v.string(),             // Rule-specific data
      enabled: v.boolean(),
    })),
    responseTemplates: v.object({    // Pre-defined responses
      greeting: v.optional(v.string()),
      farewell: v.optional(v.string()),
      fallback: v.optional(v.string()),
    }),
    allowedActions: v.array(v.string()), // ["answer_questions", "take_orders"]

    // AI model settings (via OpenRouter)
    model: v.object({
      modelName: v.string(),         // OpenRouter format: "openai/gpt-4", "anthropic/claude-3-sonnet", "meta-llama/llama-3-70b"
      temperature: v.number(),       // 0.0-1.0
      maxTokens: v.number(),
    }),

    // Memory settings
    memory: v.object({
      contextWindowSize: v.number(), // Number of messages to include (default: 10)
      summarization: v.boolean(),    // Future: auto-summarize long conversations
    }),
  }),
})
  .index("by_agent", ["organizationId", "agentId"])
  .index("by_agent_version", ["organizationId", "agentId", "version"])
```

**Relationships**:
- Belongs to: Agent
- Referenced by: Conversations (to track which config was used)

**Validation Rules**:
- `version` must increment sequentially for same `agentId`
- `config.language` must be supported ISO code
- `config.model.temperature` range 0.0-1.0
- `config.model.maxTokens` range 100-4000
- `config.memory.contextWindowSize` range 2-50 messages

**State Transitions**: Immutable (new versions created on edit)

---

### 5. Conversation

**Purpose**: Sequence of messages between end-user (customer) and agent

**Convex Schema**:
```typescript
conversations: defineTable({
  organizationId: v.string(),        // Tenant boundary
  conversationId: v.string(),        // Unique conversation ID
  agentId: v.string(),               // Which agent handled this

  // Customer identification (channel-specific)
  customerId: v.string(),            // Platform user ID (e.g., Telegram user ID)
  channelType: v.union(v.literal("telegram"), v.literal("whatsapp")),
  channelMetadata: v.any(),          // Channel-specific data (username, phone, etc.)

  // Conversation state
  status: v.union(
    v.literal("active"),             // Ongoing conversation
    v.literal("closed"),             // User ended conversation
    v.literal("archived")            // Older than retention period (soft delete)
  ),

  // Configuration snapshot
  configVersion: v.number(),         // Which AgentConfig version was used

  // Timestamps
  startedAt: v.number(),
  lastMessageAt: v.number(),
  closedAt: v.optional(v.number()),

  // Metrics
  messageCount: v.number(),
  avgResponseTime: v.number(),       // Average AI response time in ms
})
  .index("by_organization_agent", ["organizationId", "agentId"])
  .index("by_organization_customer", ["organizationId", "customerId"])
  .index("by_conversation_id", ["organizationId", "conversationId"])
  .index("by_status", ["organizationId", "status"])
  .index("by_last_message", ["organizationId", "lastMessageAt"])
```

**Relationships**:
- Belongs to: Agent, Organization
- Has many: Messages
- References: AgentConfig (version used)

**Validation Rules**:
- `conversationId` unique within `organizationId`
- `customerId` must be non-empty
- `messageCount` >= 1 (conversation created with first message)
- `closedAt` must be >= `startedAt` if present

**State Transitions**:
```
active (default on creation)
active → closed (user stops responding or sends "/end")
closed → active (user sends new message - reopens conversation)
active|closed → archived (90-day retention job)
```

---

### 6. Message

**Purpose**: Single message in a conversation (user message or agent response)

**Convex Schema**:
```typescript
messages: defineTable({
  organizationId: v.string(),        // Tenant boundary
  conversationId: v.string(),        // Parent conversation
  messageId: v.string(),             // Unique message ID

  // Message content
  sender: v.union(v.literal("user"), v.literal("agent")),
  content: v.string(),               // Message text
  timestamp: v.number(),

  // Agent response metadata (only for sender="agent")
  agentMetadata: v.optional(v.object({
    modelUsed: v.string(),           // "gpt-4", "claude-3-opus"
    promptTokens: v.number(),
    completionTokens: v.number(),
    latency: v.number(),             // Response time in ms
    langsmithTraceId: v.optional(v.string()), // Link to LangSmith trace
  })),

  // Delivery status (for agent messages sent to channels)
  deliveryStatus: v.optional(v.union(
    v.literal("pending"),
    v.literal("sent"),
    v.literal("failed")
  )),
  deliveryError: v.optional(v.string()),
})
  .index("by_conversation", ["organizationId", "conversationId", "timestamp"])
  .index("by_message_id", ["organizationId", "messageId"])
```

**Relationships**:
- Belongs to: Conversation

**Validation Rules**:
- `content` length 1-4000 characters
- `timestamp` must be sequential within conversation
- `agentMetadata` required when `sender="agent"`
- `latency` must be > 0 when present

**State Transitions**: Immutable (messages never edited, only created)

---

## Data Integrity & Multi-Tenancy

### Query Patterns

All Convex queries MUST filter by `organizationId` first:

```typescript
// CORRECT: Organization-scoped query
ctx.db.query("agents")
  .withIndex("by_organization", q => q.eq("organizationId", orgId))
  .filter(q => q.eq(q.field("status"), "active"))
  .collect();

// INCORRECT: Missing organizationId filter (security violation)
ctx.db.query("agents")
  .filter(q => q.eq(q.field("agentId"), agentId)) // ❌ Can access other orgs!
  .first();
```

### Cascading Deletes

When deleting entities, cascade to related data:

1. **Delete Organization** → Delete all Agents, Conversations, Messages, AgentConfigs
2. **Delete Agent** → Set Conversations to `archived`, preserve Messages for audit
3. **Delete Conversation** → Delete all Messages (GDPR compliance)

### Data Retention

Scheduled function runs daily:
```typescript
// convex/crons.ts
export default cronJobs;
cronJobs.daily(
  "retention-cleanup",
  { hourUTC: 2, minuteUTC: 0 },
  internal.cleanup.enforceRetention
);
```

Logic:
- Query conversations with `lastMessageAt < (now - retentionDays)`
- Update status to `archived`
- After 30 days in `archived`, permanently delete (grace period)

## Indexes Summary

**Critical Indexes** (for performance):
- `organizations.by_org_id`: Fast org lookup
- `agents.by_organization`: List org's agents
- `agents.by_agent_id`: Direct agent access with org filter
- `conversations.by_organization_agent`: Agent dashboard view
- `conversations.by_organization_customer`: Customer conversation history
- `messages.by_conversation`: Retrieve conversation history (ordered by timestamp)

**Composite Indexes** (for filtered queries):
- `agents.by_organization_status`: Dashboard filter by status
- `conversations.by_last_message`: Sort conversations by recent activity
- `agentConfigs.by_agent_version`: Config version history

## Example Queries

### 1. Get Agent with Latest Config
```typescript
const agent = await ctx.db.query("agents")
  .withIndex("by_agent_id", q => q.eq("organizationId", orgId).eq("agentId", agentId))
  .first();

const config = await ctx.db.query("agentConfigs")
  .withIndex("by_agent_version", q =>
    q.eq("organizationId", orgId)
     .eq("agentId", agentId)
     .eq("version", agent.currentConfigVersion)
  )
  .first();
```

### 2. Get Recent Conversations for Agent
```typescript
const conversations = await ctx.db.query("conversations")
  .withIndex("by_organization_agent", q =>
    q.eq("organizationId", orgId).eq("agentId", agentId)
  )
  .filter(q => q.eq(q.field("status"), "active"))
  .order("desc")
  .take(50);
```

### 3. Get Conversation History (for AI Context)
```typescript
const messages = await ctx.db.query("messages")
  .withIndex("by_conversation", q =>
    q.eq("organizationId", orgId).eq("conversationId", conversationId)
  )
  .order("desc")
  .take(10); // Last 10 messages (5 turns)

messages.reverse(); // Oldest first for LangChain
```

### 4. Multi-Tenant Isolation Test
```typescript
// User from Org A tries to access Org B's agent
const agent = await ctx.db.query("agents")
  .withIndex("by_agent_id", q =>
    q.eq("organizationId", "org_A").eq("agentId", "agent_from_org_B")
  )
  .first();

// Returns null (not an error) - timing-attack resistant
```

## Migration Strategy

### Phase 1 (MVP): Telegram Only
- `conversations.channelType` always "telegram"
- `conversations.customerId` is Telegram user ID
- `agents.channels` array has single Telegram entry

### Phase 2: Add WhatsApp
- Add WhatsApp adapter implementation
- New conversations can have `channelType="whatsapp"`
- `agents.channels` array can include both Telegram and WhatsApp
- **No schema changes required** (already designed for multi-channel)

### Future: Cross-Channel Identity
- Add `customers` table mapping Telegram user ↔ WhatsApp phone
- Conversations link to `customerId` instead of platform-specific ID
- Requires customer identification flow (out of scope for MVP)

## Summary

Data model complete:
- ✅ Multi-tenant isolation with `organizationId` partition key
- ✅ Agent lifecycle: draft → active → inactive
- ✅ Conversation memory: Messages scoped to (org, agent, customer)
- ✅ Config versioning: AgentConfig immutable with version numbers
- ✅ Modular channel support: Telegram MVP, WhatsApp-ready
- ✅ Performance indexes for dashboard queries
- ✅ GDPR compliance: Conversation deletion cascade
- ✅ 90-day retention with grace period

**Proceed to**: Generate contracts/ for API endpoints
