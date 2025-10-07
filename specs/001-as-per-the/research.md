# Research: AI Agent Platform Core

**Feature**: AI Agent Platform Core (001-as-per-the)
**Date**: 2025-10-07
**Purpose**: Validate technology choices and document architectural decisions for multi-tenant AI agent platform

## Technology Stack Validation

### 1. Convex as Backend-as-a-Service

**Decision**: Use Convex for database, real-time queries, mutations, and HTTP actions

**Rationale**:
- **Multi-tenancy support**: Convex indexes and queries filter efficiently by organizationId
- **Real-time reactivity**: Dashboard updates automatically when conversations/agents change
- **Serverless architecture**: Zero infrastructure management; auto-scales with usage
- **TypeScript-first**: Strong typing for schema, queries, and mutations reduces errors
- **Built-in HTTP actions**: Handle Telegram webhooks without separate API server
- **Scheduled functions**: Run cleanup jobs (e.g., 90-day retention enforcement) without Inngest initially

**Alternatives Considered**:
- **PostgreSQL + Prisma**: More mature, but requires server management and real-time setup complex
- **Firebase**: Similar reactivity but weaker TypeScript support and less flexible querying
- **Supabase**: Good PostgreSQL abstraction but still requires managing RLS policies manually

**Trade-offs**:
- Convex query language is proprietary (not SQL), but simpler for reactive patterns
- Vendor lock-in risk mitigated by clear data model allowing migration if needed

### 2. LangChain for AI Orchestration

**Decision**: Use LangChain to orchestrate AI model calls, manage conversation memory, and apply agent configuration

**Rationale**:
- **Conversation memory**: Built-in `BufferMemory` and `ConversationBufferWindowMemory` handle context window management
- **Prompt templating**: Inject agent configuration (language, personality, rules) into prompts dynamically
- **Model abstraction**: Swap OpenAI/Anthropic/other models without rewriting orchestration logic
- **Extensibility**: Add tools (future: order placement, calendar booking) via LangChain's tool framework
- **Production-ready**: Battle-tested in production AI applications

**Alternatives Considered**:
- **Direct OpenAI/Anthropic SDK**: Simpler but requires manual memory management and prompt engineering
- **Vercel AI SDK**: Good for streaming responses but less mature for agent configuration and memory
- **Custom orchestration**: Full control but high maintenance burden and reinventing solved problems

**Implementation Notes**:
- Store conversation history in Convex; load recent messages into LangChain memory per request
- Agent config JSON maps to LangChain system prompts and parameters
- Use `ChatOpenRouter` to access any LLM provider via unified API (see section 2a below)

### 2a. OpenRouter for Unified LLM Access

**Decision**: Use OpenRouter as single API gateway for multiple LLM providers

**Rationale**:
- **Multi-provider access**: Single API key provides access to 100+ models (OpenAI, Anthropic, Meta Llama, Google Gemini, Mistral, etc.)
- **Cost optimization**: Compare pricing across providers; route to cheapest model meeting quality requirements
- **Fallback resilience**: If primary model (e.g., GPT-4) is rate-limited, automatically fallback to alternative (e.g., Claude 3)
- **Simplified billing**: One invoice instead of managing API keys and billing for each provider
- **Agent customization**: Let users select preferred model per agent without separate integrations

**OpenRouter Features**:
- **OpenAI-compatible API**: Drop-in replacement for OpenAI SDK (`base_url` change only)
- **LangChain integration**: Native support via `ChatOpenAI` with custom base URL
- **Model routing**: Specify model via `model` parameter (e.g., `openai/gpt-4`, `anthropic/claude-3-opus`)
- **Credits system**: Pre-pay credits, pay-as-you-go pricing

**Pricing Comparison** (example):
| Model | OpenRouter | Direct Provider |
|-------|-----------|----------------|
| GPT-4 | $0.03/1K tokens | $0.03/1K tokens |
| Claude 3 Opus | $0.015/1K tokens | $0.015/1K tokens |
| Llama 3 70B | $0.0007/1K tokens | N/A (self-host only) |
| Gemini Pro | $0.0005/1K tokens | $0.0005/1K tokens |

**Implementation**:
```typescript
// LangChain with OpenRouter
import { ChatOpenAI } from "@langchain/openai";

const llm = new ChatOpenAI({
  modelName: agentConfig.model.modelName, // e.g., "openai/gpt-4"
  temperature: agentConfig.model.temperature,
  openAIApiKey: process.env.OPENROUTER_API_KEY,
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
  },
});
```

**Model Selection Strategy**:
- **Default**: `anthropic/claude-3-sonnet` (good balance of quality, speed, cost)
- **High quality**: `openai/gpt-4` or `anthropic/claude-3-opus`
- **Fast/cheap**: `meta-llama/llama-3-70b` or `google/gemini-pro`
- **Agent creators choose**: Dropdown in UI with real-time pricing displayed

**Trade-offs**:
- Slight latency overhead (~50-100ms) vs direct provider API
- Dependency on OpenRouter uptime (mitigated by their 99.9% SLA)
- Rate limits apply per OpenRouter account (not per underlying provider)

**Alternatives Considered**:
- **Direct OpenAI/Anthropic**: Requires managing multiple API keys and billing; hard to offer model choice to users
- **Self-hosted LLM gateway**: High ops burden; not suitable for MVP
- **Vercel AI SDK**: Doesn't support all providers we want (e.g., Llama, Mistral)

### 3. LangSmith for Observability

**Decision**: Use LangSmith to trace all LangChain operations (prompts, model calls, responses, latencies)

**Rationale**:
- **Debugging agent behavior**: When agents respond unexpectedly, trace shows exact prompt + model output
- **Performance monitoring**: Track latency per conversation turn, identify slow operations
- **Cost tracking**: Monitor token usage per organization for future billing
- **Native LangChain integration**: Zero-code tracing with environment variable setup

**Alternatives Considered**:
- **Custom logging**: Cheaper but requires building UI for trace visualization
- **OpenTelemetry**: More generic but requires custom instrumentation for LangChain internals
- **No observability**: Unacceptable for production AI system (constitution principle III)

**Trade-offs**:
- LangSmith is paid service; free tier sufficient for MVP (500 traces/month)
- Data sent to LangSmith (prompts, responses); ensure no PII in prompts or use self-hosted option

### 4. Telegram Bot API as Initial Channel

**Decision**: Telegram as first messaging channel with modular adapter pattern for future WhatsApp

**Rationale**:
- **Webhook-based**: Telegram sends messages to Convex HTTP action; no polling required
- **Rich features**: Supports text, images, buttons (inline keyboards) for future interactivity
- **Developer-friendly**: Easy bot setup via BotFather; generous rate limits for MVP
- **Free**: No per-message costs unlike WhatsApp Business API
- **Global reach**: 700M+ users worldwide, popular in many markets

**Architecture for Multi-Channel Support**:
```typescript
// convex/lib/messaging-adapter.ts
interface MessagingAdapter {
  sendMessage(conversationId: string, text: string): Promise<void>;
  parseIncomingMessage(payload: any): IncomingMessage;
}

class TelegramAdapter implements MessagingAdapter { ... }
// Future: WhatsAppAdapter, SlackAdapter, etc.
```

**WhatsApp Business API Considerations** (future):
- Requires Meta Business verification and phone number
- 24-hour session window (can't message users after 24h without template)
- Per-conversation pricing model (~$0.005-0.03 per conversation)
- More complex webhook verification and message formats

**Migration Path**:
- User Story 1-5 implement Telegram integration
- Add `channelType` field to conversations table
- Implement `WhatsAppAdapter` without changing core conversation logic
- Agent creators select supported channels per agent

### 5. WorkOS Authentication (Free Tier)

**Decision**: Use WorkOS free tier for email/password authentication and organization management

**Rationale**:
- **Multi-tenancy built-in**: WorkOS organizations map directly to our tenants
- **Production-ready auth**: Secure session management, password hashing, email verification
- **Future-proof**: Easy upgrade to SSO/SAML when customers need enterprise features
- **User management**: WorkOS handles password resets, email verification, session management

**Free Tier Limitations**:
- No Single Sign-On (SSO/SAML)
- No Directory Sync (SCIM)
- No Audit Logs API
- 1M monthly active users limit (sufficient for MVP)

**Implementation**:
- Next.js middleware validates WorkOS session on protected routes
- Convex auth function extracts organizationId from WorkOS session token
- All queries/mutations require valid organizationId

**Trade-offs**:
- Free tier suitable for MVP; upgrade cost predictable when needed
- WorkOS abstraction simpler than rolling own auth or managing NextAuth.js complexity

### 6. Vercel for Next.js Hosting

**Decision**: Deploy Next.js dashboard to Vercel

**Rationale**:
- **Zero-config deployment**: Push to GitHub, Vercel auto-deploys
- **Edge functions**: Fast dashboard load times globally
- **Built for Next.js**: Optimal performance for App Router, RSC, server actions
- **Free tier**: Generous for MVP (100GB bandwidth, unlimited serverless function executions)

**Alternatives Considered**:
- **Self-hosted (Railway, Fly.io)**: More control but requires infrastructure management
- **Netlify**: Similar to Vercel but weaker Next.js optimization

### 7. Inngest for Background Jobs (Optional)

**Decision**: Start without Inngest; add if Convex scheduled functions insufficient

**Rationale**:
- **Convex scheduled functions**: Handle 90-day retention cleanup, metrics aggregation initially
- **Inngest advantages**: Retry logic, fan-out jobs, durable execution for complex workflows
- **When to add**: If we need message retry queues, multi-step agent workflows, or complex job orchestration

**Current Scope**:
- Retention cleanup: Convex cron job runs daily, deletes old conversations
- Message handling: Synchronous in Telegram HTTP action; add retry queue if failure rate >1%

## Data Architecture Decisions

### Multi-Tenant Data Isolation

**Strategy**: All Convex tables include `organizationId` as first field; all queries filter by organizationId

**Schema Pattern**:
```typescript
// convex/schema.ts
agents: defineTable({
  organizationId: v.string(),
  agentId: v.string(),
  name: v.string(),
  // ...
}).index("by_organization", ["organizationId"])

conversations: defineTable({
  organizationId: v.string(),
  agentId: v.string(),
  telegramUserId: v.string(),
  // ...
}).index("by_organization_agent", ["organizationId", "agentId"])
```

**Security Enforcement**:
- Convex auth function extracts organizationId from WorkOS session
- All queries receive `ctx.auth.organizationId` automatically
- Attempting to access other org's data returns empty results (not error to avoid timing attacks)

### Conversation Memory Strategy

**Problem**: AI model needs recent conversation context; Convex stores full history

**Solution**: Hybrid approach
1. **Full persistence**: Store all messages in Convex `messages` table
2. **Context window**: Query last N messages (10 messages = 5 turns) per conversation
3. **LangChain memory**: Load recent messages into `ConversationBufferWindowMemory` per request
4. **No caching initially**: Stateless LangChain orchestration; refetch messages per request

**Future Optimization** (if latency becomes issue):
- Cache conversation context in Convex with TTL
- Use LangChain's Redis-backed memory for frequently active conversations

### Agent Configuration Schema

**Decision**: Store agent config as JSON with Zod schema validation

**Config Structure**:
```typescript
{
  language: "en" | "es" | ...,
  personality: {
    tone: "formal" | "casual",
    verbosity: "concise" | "detailed"
  },
  rules: [
    { type: "business_hours", value: "9am-5pm EST" },
    { type: "custom_rule", value: "Only accept orders over $10" }
  ],
  responseTemplates: {
    greeting: "Hello! How can I help you today?",
    // ...
  },
  allowedActions: ["answer_questions", "take_orders"]
}
```

**Version Control**: Each config change creates new row with incremented `version` field; conversations reference `configVersion` used

## Performance Considerations

### 3-Second Response Time Target

**Breakdown**:
- Telegram → Convex webhook: ~100ms (network)
- Convex: Load conversation + agent config: ~50ms (indexed queries)
- LangChain: Generate AI response: ~1-2s (model latency)
- Convex: Save message: ~50ms
- Convex → Telegram send message: ~100ms
- **Total**: ~1.5-2.5s (comfortably under 3s target)

**Risk Mitigation**:
- If model latency spikes, implement streaming responses (future)
- If Convex queries slow, add indexes or denormalize data
- Monitor P95/P99 latencies in LangSmith

### Concurrent Conversations

**Target**: 100+ concurrent conversations

**Convex Scaling**: Auto-scales serverless functions; no manual configuration needed
**LangChain Orchestration**: Stateless; each conversation turn is independent function invocation
**Bottleneck**: AI model API rate limits (OpenAI: 3500 RPM on tier 1)

**Mitigation**:
- 100 concurrent conversations = ~1.67 requests/second (well under rate limits)
- If needed, implement request queuing or multi-model failover

## Testing Strategy

### Test-First Development (Constitution Principle II)

**Test Types**:

1. **Conversation Flow Tests** (E2E with Playwright):
   - Simulate Telegram webhook → verify AI response sent
   - Test multi-turn conversations maintain context
   - Verify configuration changes apply to new conversations

2. **Multi-Tenant Isolation Tests** (Integration):
   - Create agents for Org A and Org B
   - Verify Org A queries return only Org A data
   - Test direct ID access fails across orgs

3. **Memory Persistence Tests** (Integration):
   - Create conversation, close session, reopen
   - Verify full history retrieved
   - Test 90-day retention enforces deletion

4. **Agent Configuration Tests** (Unit + Integration):
   - Test config validation rejects invalid JSON
   - Verify personality changes affect LangChain prompts
   - Test rule enforcement in conversation logic

**Test Execution**:
- Vitest for fast unit tests of pure functions
- Playwright for E2E tests against local Convex dev deployment
- CI runs all tests on PR; blocks merge if failures

## Security & Compliance

### Data Protection

**At Rest**: Convex encrypts all data at rest (AES-256)
**In Transit**: HTTPS for all API calls (Convex, Telegram, WorkOS)
**Secrets Management**:
- API keys in Convex environment variables (not in code)
- WorkOS session tokens validated on every request

### GDPR Compliance (FR-024)

**Right to Deletion**: Implement Convex mutation `deleteCustomerData(organizationId, telegramUserId)`
- Deletes all conversations and messages for customer
- Cascades to related entities

**Data Retention**: Scheduled function runs daily, deletes conversations older than 90 days

### Rate Limiting

**Telegram Bot API**: 30 messages/second per bot (generous for MVP)
**Convex**: No explicit rate limits on free tier; fair-use policy
**AI Model API**: OpenAI tier 1 (3500 RPM) sufficient for 100 concurrent conversations

## Deployment Architecture

```
┌─────────────────┐
│  Telegram User  │
└────────┬────────┘
         │ Sends message
         ▼
┌─────────────────┐
│ Telegram Server │
└────────┬────────┘
         │ Webhook POST
         ▼
┌──────────────────────────────┐
│   Convex HTTP Action         │
│   (telegram.ts)              │
│   - Parse message            │
│   - Load conversation        │
│   - Call LangChain           │
│   - Save response            │
│   - Send via Telegram API    │
└───────┬──────────────────────┘
        │
        ├─ Query ──► Convex DB (agents, conversations, messages)
        │
        ├─ Orchestrate ──► LangChain
        │                   │
        │                   └─ Call ──► OpenAI/Anthropic API
        │                   │
        │                   └─ Trace ──► LangSmith
        │
        └─ Send ──► Telegram Bot API

┌──────────────────┐
│  Next.js App     │ ◄── User browses dashboard
│  (Vercel)        │
└────────┬─────────┘
         │
         ├─ Auth ──► WorkOS API
         │
         └─ Query ──► Convex (reactive subscriptions)
```

## Open Questions / Future Research

1. **AI Model Selection**: Which model as default for MVP?
   - Decision: Use `anthropic/claude-3-sonnet` via OpenRouter as default (good balance of quality, speed, cost)
   - Allow agent creators to select from full OpenRouter catalog in UI

2. **Streaming Responses**: Should we stream AI responses token-by-token to Telegram?
   - Decision: Not for MVP (added complexity); implement if users request it

3. **Agent Training** (Future Feature): How to let users upload docs/FAQs?
   - Research: LangChain document loaders + vector store (Pinecone/Weaviate)
   - Out of scope for MVP

4. **WhatsApp Business API Setup**: What's the approval timeline?
   - Research: Meta business verification takes 1-2 weeks
   - Plan: Start in parallel with MVP development

## Summary

All technology choices validated and ready for Phase 1 design:
- ✅ Convex provides multi-tenant data layer with real-time queries
- ✅ LangChain orchestrates AI with memory and config management
- ✅ OpenRouter provides unified access to 100+ LLM models via single API
- ✅ LangSmith traces all operations for debugging (principle III)
- ✅ Telegram MVP with modular adapter for future channels
- ✅ WorkOS free tier sufficient for MVP authentication
- ✅ Vercel hosts Next.js dashboard with zero config
- ✅ Performance targets achievable with chosen stack
- ✅ Test strategy aligns with constitution principle II

**Proceed to Phase 1**: Generate data-model.md and contracts/
