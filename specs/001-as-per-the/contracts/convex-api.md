# Convex API Contracts

**Feature**: AI Agent Platform Core (001-as-per-the)
**Date**: 2025-10-07
**API Type**: Convex queries, mutations, and HTTP actions
**Authentication**: WorkOS session token (validated in all functions)

## Overview

This document defines the Convex function contracts (queries, mutations, HTTP actions) that implement the AI Agent Platform API. All functions enforce multi-tenant isolation by extracting `organizationId` from the authenticated session.

## Authentication Pattern

All Convex functions receive authentication context:

```typescript
// convex/auth.ts helper
export async function requireAuth(ctx: QueryCtx | MutationCtx): Promise<{
  userId: string;
  organizationId: string;
}> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthenticated");

  // Extract organizationId from WorkOS session token
  const organizationId = identity.orgId;
  if (!organizationId) throw new Error("No organization");

  return {
    userId: identity.subject,
    organizationId,
  };
}
```

## Agents API

### Query: `agents.list`

**Purpose**: List all agents for the authenticated organization

**Input**:
```typescript
{
  status?: "draft" | "active" | "inactive"; // Optional filter
}
```

**Output**:
```typescript
{
  agents: Array<{
    _id: Id<"agents">;
    organizationId: string;
    agentId: string;
    name: string;
    description?: string;
    type: "support" | "sales" | "orders" | "general";
    status: "draft" | "active" | "inactive";
    createdAt: number;
    updatedAt: number;
    currentConfigVersion: number;
    metrics: {
      totalConversations: number;
      avgResponseTime: number;
      lastConversationAt?: number;
    };
  }>;
}
```

**Security**: Filters by `ctx.auth.organizationId` automatically

---

### Query: `agents.get`

**Purpose**: Get single agent details with current configuration

**Input**:
```typescript
{
  agentId: string;
}
```

**Output**:
```typescript
{
  agent: {
    _id: Id<"agents">;
    organizationId: string;
    agentId: string;
    name: string;
    description?: string;
    type: "support" | "sales" | "orders" | "general";
    status: "draft" | "active" | "inactive";
    createdBy: string;
    createdAt: number;
    updatedAt: number;
    currentConfigVersion: number;
    channels: Array<{
      type: "telegram" | "whatsapp";
      enabled: boolean;
      config: any;
    }>;
    metrics: { ... };
  };
  config: {
    _id: Id<"agentConfigs">;
    version: number;
    createdAt: number;
    createdBy: string;
    config: { ... }; // Full AgentConfig.config object
  };
}
```

**Errors**:
- `AgentNotFound`: Agent doesn't exist in this organization
- `Unauthenticated`: No valid session

---

### Mutation: `agents.create`

**Purpose**: Create new agent (User Story 1)

**Input**:
```typescript
{
  name: string;                              // 1-100 chars
  description?: string;
  type: "support" | "sales" | "orders" | "general";
  initialConfig: {
    language: string;                        // ISO code: "en", "es"
    personality: {
      tone: "formal" | "casual";
      verbosity: "concise" | "detailed";
    };
    systemPrompt?: string;                   // Optional custom prompt
  };
}
```

**Output**:
```typescript
{
  agentId: string;                           // Generated unique ID
  configVersion: number;                     // Initial version = 1
}
```

**Side Effects**:
1. Creates row in `agents` table with `status="draft"`
2. Creates row in `agentConfigs` table with `version=1`
3. Generates unique `agentId` within organization
4. Sets `createdBy` to authenticated user ID

**Validation**:
- `name` length 1-100
- `language` must be supported ISO code
- Returns error if agent name already exists (case-insensitive)

---

### Mutation: `agents.updateConfig`

**Purpose**: Update agent configuration (User Story 3)

**Input**:
```typescript
{
  agentId: string;
  config: {
    language?: string;
    personality?: {
      tone?: "formal" | "casual";
      verbosity?: "concise" | "detailed";
    };
    systemPrompt?: string;
    rules?: Array<{
      type: string;
      value: string;
      enabled: boolean;
    }>;
    responseTemplates?: {
      greeting?: string;
      farewell?: string;
      fallback?: string;
    };
    allowedActions?: string[];
    model?: {
      modelName: string;                     // OpenRouter format: "anthropic/claude-3-sonnet", "openai/gpt-4"
      temperature: number;                   // 0.0-1.0
      maxTokens: number;
    };
    memory?: {
      contextWindowSize: number;             // 2-50
      summarization: boolean;
    };
  };
}
```

**Output**:
```typescript
{
  newConfigVersion: number;                  // Incremented version
  affectedConversations: number;             // Count of active conversations (informational)
}
```

**Side Effects**:
1. Creates new row in `agentConfigs` with incremented `version`
2. Updates `agents.currentConfigVersion` to new version
3. Updates `agents.updatedAt` timestamp
4. Existing conversations continue using old config; new conversations use new config

**Validation**:
- Merge provided fields with existing config (partial update)
- Validate ranges: `temperature` 0.0-1.0, `maxTokens` 100-4000, `contextWindowSize` 2-50
- Return error if validation fails (no partial commit)

---

### Mutation: `agents.updateStatus`

**Purpose**: Activate, deactivate, or archive agent

**Input**:
```typescript
{
  agentId: string;
  status: "draft" | "active" | "inactive";
}
```

**Output**:
```typescript
{
  success: boolean;
}
```

**Validation**:
- Can only set `status="active"` if agent has:
  - Valid configuration (`currentConfigVersion` references existing config)
  - At least one enabled channel
- Cannot delete agent (must set `status="inactive"` to preserve conversation history)

---

### Mutation: `agents.delete`

**Purpose**: Soft-delete agent (sets to inactive, preserves data)

**Input**:
```typescript
{
  agentId: string;
}
```

**Output**:
```typescript
{
  success: boolean;
  archivedConversations: number;             // Count of conversations archived
}
```

**Side Effects**:
1. Sets `agents.status="inactive"`
2. Sets all conversations for this agent to `status="archived"`
3. Preserves messages for audit/compliance

---

## Conversations API

### Query: `conversations.list`

**Purpose**: List conversations for agent or customer (User Story 4)

**Input**:
```typescript
{
  agentId?: string;                          // Filter by agent
  customerId?: string;                       // Filter by customer
  status?: "active" | "closed" | "archived";
  dateFrom?: number;                         // Timestamp filter
  dateTo?: number;
  limit?: number;                            // Default 50, max 200
  cursor?: string;                           // Pagination cursor
}
```

**Output**:
```typescript
{
  conversations: Array<{
    _id: Id<"conversations">;
    conversationId: string;
    agentId: string;
    agentName: string;                       // Denormalized for display
    customerId: string;
    channelType: "telegram" | "whatsapp";
    channelMetadata: any;                    // Username, phone, etc.
    status: "active" | "closed" | "archived";
    startedAt: number;
    lastMessageAt: number;
    closedAt?: number;
    messageCount: number;
    avgResponseTime: number;
  }>;
  nextCursor?: string;                       // Pagination
  hasMore: boolean;
}
```

**Sorting**: By `lastMessageAt` descending (most recent first)

---

### Query: `conversations.get`

**Purpose**: Get conversation details with full message history

**Input**:
```typescript
{
  conversationId: string;
}
```

**Output**:
```typescript
{
  conversation: {
    _id: Id<"conversations">;
    conversationId: string;
    agentId: string;
    customerId: string;
    channelType: "telegram" | "whatsapp";
    channelMetadata: any;
    status: "active" | "closed" | "archived";
    startedAt: number;
    lastMessageAt: number;
    closedAt?: number;
    messageCount: number;
    avgResponseTime: number;
  };
  messages: Array<{
    _id: Id<"messages">;
    messageId: string;
    sender: "user" | "agent";
    content: string;
    timestamp: number;
    agentMetadata?: {
      modelUsed: string;
      promptTokens: number;
      completionTokens: number;
      latency: number;
      langsmithTraceId?: string;
    };
    deliveryStatus?: "pending" | "sent" | "failed";
    deliveryError?: string;
  }>;
  agent: {
    agentId: string;
    name: string;
  };
}
```

**Errors**:
- `ConversationNotFound`: Conversation doesn't exist in this organization

---

### Mutation: `conversations.create`

**Purpose**: Start new conversation (called by Telegram webhook or future API)

**Input**:
```typescript
{
  agentId: string;
  customerId: string;                        // Telegram user ID, WhatsApp phone, etc.
  channelType: "telegram" | "whatsapp";
  channelMetadata: any;                      // Channel-specific data
  initialMessage: string;                    // First user message
}
```

**Output**:
```typescript
{
  conversationId: string;
  messageId: string;                         // User's message ID
}
```

**Side Effects**:
1. Creates row in `conversations` table with `status="active"`
2. Creates first message in `messages` table with `sender="user"`
3. Snapshots `configVersion` from agent's `currentConfigVersion`
4. Triggers AI response generation (see `messages.sendAgentResponse`)

---

### Mutation: `conversations.close`

**Purpose**: Mark conversation as closed (user ends conversation)

**Input**:
```typescript
{
  conversationId: string;
}
```

**Output**:
```typescript
{
  success: boolean;
}
```

**Side Effects**:
- Sets `conversations.status="closed"`
- Sets `conversations.closedAt=now()`
- Can be reopened if user sends new message

---

## Messages API

### Mutation: `messages.create`

**Purpose**: Add user message to conversation (called by Telegram webhook)

**Input**:
```typescript
{
  conversationId: string;
  content: string;                           // 1-4000 chars
  timestamp: number;
}
```

**Output**:
```typescript
{
  messageId: string;
}
```

**Side Effects**:
1. Creates row in `messages` table with `sender="user"`
2. Updates `conversations.lastMessageAt` and increments `messageCount`
3. If conversation was `status="closed"`, reopens to `status="active"`

---

### Mutation: `messages.sendAgentResponse`

**Purpose**: Generate AI response and send to customer (internal function called after user message)

**Input**:
```typescript
{
  conversationId: string;
  userMessageId: string;
}
```

**Output**:
```typescript
{
  agentMessageId: string;
  langsmithTraceId: string;                  // Link to LangSmith trace
  latency: number;                           // Response generation time
}
```

**Side Effects**:
1. Query last N messages from conversation (per config `contextWindowSize`)
2. Load agent config for this conversation's `configVersion`
3. Call LangChain orchestrator with config + message history
4. Trace operation in LangSmith
5. Save agent response to `messages` table with metadata
6. Send message via channel adapter (Telegram Bot API, WhatsApp API)
7. Update conversation metrics

**Error Handling**:
- If AI model fails: Save message with `deliveryStatus="failed"` and error details
- If channel send fails: Save message but mark `deliveryStatus="failed"`
- Retry logic: Queue for retry (future: Inngest integration)

---

## Telegram Webhook API

### HTTP Action: `telegram.webhook`

**Purpose**: Receive incoming messages from Telegram Bot API

**Endpoint**: `https://[convex-deployment].convex.site/telegram/webhook`

**Method**: POST

**Input** (Telegram Update format):
```json
{
  "update_id": 123456789,
  "message": {
    "message_id": 1,
    "from": {
      "id": 987654321,
      "first_name": "John",
      "username": "john_doe"
    },
    "chat": {
      "id": 987654321,
      "type": "private"
    },
    "text": "Hello, I need help"
  }
}
```

**Output**:
```json
{
  "ok": true
}
```

**Processing Flow**:
1. Validate Telegram webhook signature (optional but recommended)
2. Extract `telegramUserId = update.message.from.id`
3. Extract `message = update.message.text`
4. Determine which agent to route to:
   - Query `agents` table for Telegram bot token match
   - If no existing conversation, create new one
   - If existing conversation, load it
5. Call `conversations.create` or `messages.create` mutation
6. Call `messages.sendAgentResponse` to generate AI reply
7. Return 200 OK immediately (Telegram expects fast response)

**Error Handling**:
- If agent not found: Send "Bot not configured" message
- If AI generation fails: Send "Sorry, I'm having trouble" fallback
- Log all errors to Convex for debugging

**Security**:
- Validate Telegram webhook secret token (env var `TELEGRAM_WEBHOOK_SECRET`)
- Rate limiting: Reject if same user sends >10 messages/second (spam protection)

---

## Admin API (Future)

### Query: `admin.getOrganizationStats`

**Purpose**: Org-level dashboard metrics

**Input**: None (uses `ctx.auth.organizationId`)

**Output**:
```typescript
{
  totalAgents: number;
  activeAgents: number;
  totalConversations: number;
  conversationsToday: number;
  avgResponseTime: number;
  topAgents: Array<{
    agentId: string;
    name: string;
    conversationCount: number;
  }>;
}
```

---

## API Errors

**Standard Error Format**:
```typescript
{
  code: string;                              // Machine-readable error code
  message: string;                           // Human-readable message
  details?: any;                             // Optional additional context
}
```

**Common Error Codes**:
- `UNAUTHENTICATED`: No valid session token
- `UNAUTHORIZED`: User doesn't have permission
- `NOT_FOUND`: Resource doesn't exist in this organization
- `VALIDATION_ERROR`: Input validation failed
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `AI_MODEL_ERROR`: AI model API failed
- `CHANNEL_ERROR`: Message delivery to Telegram/WhatsApp failed

---

## Rate Limiting

**Per Organization**:
- Agent creation: 100/hour
- Configuration updates: 200/hour
- Conversation queries: 1000/hour

**Per User (Telegram)**:
- Messages: 10/second (spam protection)
- Conversation creation: 5/minute

**Implementation**: Convex doesn't have built-in rate limiting; implement with counter in database + TTL

---

## Testing Contracts

**Test Strategy** (per Constitution Principle II):

1. **Contract Tests** (verify function signatures):
   - Test all queries return expected shape
   - Test all mutations accept valid input
   - Test error cases throw correct error codes

2. **Integration Tests** (E2E flows):
   - Create agent → Update config → Send message → Verify response
   - Multi-tenant isolation: Org A can't access Org B data
   - Memory persistence: Close conversation → Reopen → Verify history

3. **Load Tests** (performance validation):
   - 100 concurrent conversations meet 3s response time target
   - Dashboard queries load in <2s

---

## Summary

Convex API contracts complete:
- ✅ Agents API: CRUD operations with config versioning
- ✅ Conversations API: List, get, create, close with pagination
- ✅ Messages API: User messages + AI response generation
- ✅ Telegram webhook: HTTP action for incoming messages
- ✅ Multi-tenant isolation: All functions filter by organizationId
- ✅ Error handling: Standard error format with codes
- ✅ Test strategy: Contract, integration, and load tests

**Proceed to**: Generate quickstart.md
