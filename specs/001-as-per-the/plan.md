# Implementation Plan: AI Agent Platform Core

**Branch**: `001-as-per-the` | **Date**: 2025-10-07 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-as-per-the/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build a multi-tenant AI agent platform enabling businesses to create, configure, and deploy conversational agents for customer support, sales, and other use cases. Agents are fully customizable (language, personality, rules) with persistent memory per customer and per agent. Initial delivery via Telegram bot with modular architecture supporting future WhatsApp and other channel integrations. All data isolated by organization using WorkOS authentication.

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 20+
**Primary Dependencies**: Next.js 14 (App Router), Convex (BaaS + DB), LangChain (orchestration), LangSmith (observability), WorkOS (auth - free tier), OpenRouter (unified LLM API)
**Storage**: Convex (real-time serverless database with reactive queries)
**Testing**: Vitest for unit tests, Playwright for E2E tests
**Target Platform**: Fully serverless (Vercel for Next.js, Convex cloud, optional Inngest for background jobs in production)
**Project Type**: Web application (Next.js frontend + Convex backend functions)
**Performance Goals**: 3-second AI response time, 100+ concurrent conversations, <2s dashboard load
**Constraints**: WorkOS free tier (no SSO/enterprise features), Telegram Bot API rate limits, AI model API latency
**Scale/Scope**: MVP targets 10-50 organizations, 1000s of conversations, modular for future WhatsApp expansion

**Architecture Notes**:
- **Convex**: Replaces traditional backend - provides reactive queries, mutations, HTTP actions, and scheduled functions
- **LangChain**: Orchestrates AI model calls, manages conversation context, applies agent configuration
- **OpenRouter**: Unified API for multiple LLM providers (OpenAI, Anthropic, Meta, Google, etc.) - single integration, multi-model support
- **LangSmith**: Traces all LangChain operations (prompts, model calls, responses) for debugging
- **Telegram Bot API**: Webhook-based message delivery; Convex HTTP actions handle incoming messages
- **WorkOS Free Tier**: Email/password auth only; no SSO, Directory Sync, or enterprise features
- **Inngest** (optional): Background job processing for async tasks (message retries, cleanup jobs) if Convex scheduled functions insufficient

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify compliance with `.specify/memory/constitution.md` principles:

- [x] **Agent-First Development**: All 5 user stories map to agent lifecycle (create, configure, monitor) or end-user conversation experience
- [x] **Test-First Development**: Test plan includes conversation flow tests, memory persistence tests, multi-tenant isolation tests
- [x] **Observability & Debuggability**: LangSmith traces all AI operations; structured logging for conversations, config changes, auth events
- [x] **Agent Modularity & Composability**: LangChain orchestration separate from Convex storage; messaging platform abstraction supports Telegram → WhatsApp expansion
- [x] **Security-First & Multi-Tenant Isolation**: Convex schema uses organizationId partition key; WorkOS auth validates all requests; data scoped to (org, agent, customer)
- [x] **Memory Persistence & Consistency**: Conversation history persisted in Convex per (organizationId, agentId, telegramUserId); agent config versioned per (organizationId, agentId, version)
- [x] **Agent Customizability & Configuration**: Agent config stored as JSON with language, personality, rules, templates; changes apply immediately to new conversations

**Violations**: None - all constitutional principles satisfied

**Initial Gate**: ✅ PASSED - Ready for Phase 0 research

## Project Structure

### Documentation (this feature)

```
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```
convex/
├── schema.ts                    # Convex data schema (organizations, agents, conversations, messages)
├── agents.ts                    # Mutations/queries for agent CRUD
├── conversations.ts             # Mutations/queries for conversation management
├── messages.ts                  # Message persistence and retrieval
├── auth.ts                      # WorkOS authentication integration
├── telegram.ts                  # HTTP actions for Telegram webhook
├── langchain/
│   ├── orchestrator.ts          # LangChain conversation orchestration
│   ├── memory.ts                # Conversation memory management
│   └── config-loader.ts         # Load agent config into LangChain
└── lib/
    ├── telegram-client.ts       # Telegram Bot API wrapper
    └── messaging-adapter.ts     # Abstract interface for future channels

src/
├── app/                         # Next.js App Router
│   ├── (auth)/                  # Auth group
│   │   ├── login/
│   │   └── signup/
│   ├── (dashboard)/             # Protected dashboard routes
│   │   ├── agents/
│   │   │   ├── page.tsx         # Agent list
│   │   │   ├── [agentId]/       # Agent details
│   │   │   └── new/             # Create agent
│   │   ├── conversations/
│   │   │   └── [conversationId]/
│   │   └── settings/
│   ├── api/                     # Next.js API routes (if needed)
│   └── layout.tsx
├── components/
│   ├── agents/
│   │   ├── AgentForm.tsx
│   │   ├── AgentCard.tsx
│   │   └── ConfigEditor.tsx
│   ├── conversations/
│   │   ├── ConversationList.tsx
│   │   ├── MessageThread.tsx
│   │   └── ConversationFilters.tsx
│   └── ui/                      # Shared UI components
└── lib/
    ├── convex.ts                # Convex client setup
    └── workos.ts                # WorkOS client setup

tests/
├── e2e/                         # Playwright tests
│   ├── auth.spec.ts
│   ├── agent-creation.spec.ts
│   └── conversations.spec.ts
└── unit/                        # Vitest unit tests
    ├── convex/
    │   └── agents.test.ts
    └── langchain/
        └── orchestrator.test.ts

.env.local                       # Local environment variables (gitignored)
.env.example                     # Example env vars
```

**Structure Decision**: Web application using Next.js App Router with Convex as backend. All server-side logic (queries, mutations, HTTP actions, LangChain orchestration) lives in `convex/` directory. Next.js `src/app/` handles UI routing and client components. This structure leverages Convex's built-in backend capabilities, eliminating need for separate API layer.

**Key Directories**:
- `convex/`: Serverless backend functions (queries, mutations, HTTP actions for Telegram webhook)
- `convex/langchain/`: AI orchestration logic separate from data layer (modularity principle)
- `src/app/`: Next.js pages using App Router with route groups for auth/dashboard
- `src/components/`: React components organized by domain (agents, conversations)
- `tests/`: E2E tests with Playwright, unit tests with Vitest

## Complexity Tracking

*Fill ONLY if Constitution Check has violations that must be justified*

No violations - complexity tracking not required for this feature.

---

## Phase 0: Research Summary

**Status**: ✅ Complete

**Artifacts**:
- [research.md](research.md): Technology stack validation and architectural decisions

**Key Decisions**:
1. **Convex**: Multi-tenant BaaS with real-time queries, serverless functions, HTTP actions
2. **LangChain**: AI orchestration with memory management and model abstraction
3. **OpenRouter**: Unified API for 100+ LLM models (single integration, multi-provider support)
4. **LangSmith**: Observability for debugging agent behavior (traces all LangChain operations)
5. **Telegram MVP**: Initial channel with modular adapter for WhatsApp expansion
6. **WorkOS Free Tier**: Email/password auth sufficient for MVP (no SSO needed)
7. **Vercel**: Zero-config Next.js deployment
8. **Performance**: 3s response time achievable (1-2s model latency + network overhead)

**All NEEDS CLARIFICATION resolved**: No open questions remain

---

## Phase 1: Design Summary

**Status**: ✅ Complete

**Artifacts**:
- [data-model.md](data-model.md): Complete entity schema with multi-tenant isolation
- [contracts/convex-api.md](contracts/convex-api.md): Convex functions (queries, mutations, HTTP actions)
- [quickstart.md](quickstart.md): End-to-end setup and testing guide

**Data Model Highlights**:
- 6 core entities: Organization, User, Agent, AgentConfig, Conversation, Message
- All tables partitioned by `organizationId` (multi-tenant isolation)
- Agent config versioning: Immutable configs with incremented version numbers
- Modular channel support: `channelType` field supports Telegram → WhatsApp expansion
- Indexes optimized for dashboard queries and conversation history retrieval

**API Contracts Highlights**:
- **Agents API**: CRUD with config versioning (create, get, list, updateConfig, updateStatus)
- **Conversations API**: List with pagination, filters, and full message history
- **Messages API**: User messages + AI response generation with LangChain orchestration
- **Telegram Webhook**: HTTP action receives Telegram updates, routes to agents
- **Security**: All functions call `requireAuth()` to extract organizationId from WorkOS session

**Quickstart Validation**:
- All 5 user stories testable end-to-end
- All 8 success criteria verifiable
- LangSmith integration for debugging agent behavior

---

## Final Constitution Check

*GATE: Re-evaluated after Phase 1 design*

- [x] **Agent-First Development**: All APIs map to agent lifecycle (create → configure → deploy → monitor)
- [x] **Test-First Development**: Quickstart includes E2E tests, contract tests, integration tests
- [x] **Observability & Debuggability**: LangSmith traces every AI operation; Convex logs all mutations
- [x] **Agent Modularity & Composability**: LangChain orchestration decoupled from Convex storage; messaging adapter abstracts channels
- [x] **Security-First & Multi-Tenant Isolation**: All queries filter by organizationId; WorkOS validates all requests; no cross-org data leaks possible
- [x] **Memory Persistence & Consistency**: Conversation history stored in Convex per (org, agent, customer); config versioning ensures consistency
- [x] **Agent Customizability & Configuration**: JSON config with language, personality, rules, templates; changes apply immediately to new conversations

**Final Gate**: ✅ PASSED - All principles satisfied in final design

---

## Implementation Readiness

**Ready for `/speckit.tasks`**: Yes

**Summary**:
- ✅ Technical stack validated and research complete
- ✅ Data model designed with multi-tenant isolation
- ✅ API contracts defined for all user stories
- ✅ Quickstart validates end-to-end flows
- ✅ Constitution compliance verified (both gates passed)
- ✅ Performance targets achievable (3s response time)
- ✅ Modular architecture supports future expansion (WhatsApp, other channels)

**Next Steps**:
1. Run `/speckit.tasks` to generate tasks.md with dependency-ordered implementation tasks
2. Begin implementation following test-first approach
3. Use quickstart.md to validate each user story incrementally
