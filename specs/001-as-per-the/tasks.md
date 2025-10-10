# Tasks: AI Agent Platform Core

**Feature**: AI Agent Platform Core (001-as-per-the)
**Date**: 2025-10-07
**Input**: Design documents from `/specs/001-as-per-the/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/convex-api.md, quickstart.md

**Tests**: Tests are NOT explicitly requested in the spec, so test tasks are excluded from this implementation plan. Focus is on delivering functional implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. All P1 stories are required for MVP.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4, US5)
- Include exact file paths in descriptions

## Path Conventions
Based on plan.md structure:
- **Convex functions**: `convex/` (queries, mutations, HTTP actions)
- **Next.js app**: `src/app/` (App Router pages)
- **React components**: `src/components/`
- **Shared libraries**: `src/lib/`, `convex/lib/`
- **LangChain logic**: `convex/langchain/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize Next.js (latest) with TypeScript and App Router using Yarn
- [x] T002 Install core dependencies (Convex, WorkOS, LangChain, OpenRouter-compatible SDK, LangSmith)
- [x] T003 [P] Create project directory structure per plan.md (convex/, src/, tests/)
- [x] T004 [P] Configure environment variables template in .env.example
- [x] T005 [P] Setup TypeScript configuration for Next.js and Convex
- [x] T006 [P] Configure ESLint and Prettier for code quality

Note: initialized with Next.js 15 (latest at implementation time) and Yarn; scaffolded App Router in `src/app/` and added Prettier + ESLint configuration.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented
**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T007 Define Convex schema in convex/schema.ts (all 6 tables: organizations, users, agents, agentConfigs, conversations, messages)
- [x] T008 [P] Implement WorkOS authentication helper in convex/auth.ts (requireAuth function)
- [x] T009 [P] Create Convex client setup in src/lib/convex.ts
- [x] T010 [P] Create WorkOS client setup in src/lib/workos.ts
- [x] T011 Implement messaging adapter interface in convex/lib/messaging-adapter.ts
- [x] T012 Create Telegram client wrapper in convex/lib/telegram-client.ts
- [x] T013 [P] Setup LangSmith environment configuration for tracing
- [x] T014 [P] Setup OpenRouter configuration in convex/lib/openrouter-config.ts
- [x] T015 Create Next.js authentication middleware for protected routes
- [x] T016 [P] Implement base error handling utilities in convex/lib/errors.ts
- [x] T017 [P] Create shared UI components in src/components/ui/ (layout, buttons, forms)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Agent Creator Onboards and Creates First Agent (Priority: P1) 🎯 MVP

**Goal**: Enable business owners to authenticate, create their first AI agent, and configure basic settings (purpose, language, rules)

**Independent Test**: Authenticate a user, create an agent with basic configuration, and verify the agent is persisted with correct organizational isolation

### Implementation for User Story 1

- [x] T018 [P] [US1] Implement agents.list query in convex/agents.ts
- [x] T019 [P] [US1] Implement agents.get query in convex/agents.ts
- [x] T020 [US1] Implement agents.create mutation in convex/agents.ts (creates agent + initial config)
- [x] T021 [US1] Implement agents.updateConfig mutation in convex/agents.ts (versioning logic)
- [x] T022 [P] [US1] Implement agents.updateStatus mutation in convex/agents.ts
- [x] T023 [P] [US1] Implement agents.delete mutation in convex/agents.ts (soft delete)
- [x] T024 [P] [US1] Create signup page in src/app/(auth)/signup/page.tsx
- [x] T025 [P] [US1] Create login page in src/app/(auth)/login/page.tsx
- [x] T026 [US1] Create WorkOS auth callback handler in src/app/(auth)/callback/page.tsx
- [x] T027 [US1] Create dashboard layout in src/app/(dashboard)/layout.tsx
- [x] T028 [US1] Create agent list page in src/app/(dashboard)/agents/page.tsx
- [x] T029 [US1] Create new agent form page in src/app/(dashboard)/agents/new/page.tsx
- [x] T030 [P] [US1] Build AgentForm component in src/components/agents/AgentForm.tsx
- [x] T031 [P] [US1] Build AgentCard component in src/components/agents/AgentCard.tsx
- [x] T032 [P] [US1] Build ConfigEditor component in src/components/agents/ConfigEditor.tsx
- [x] T033 [US1] Create agent details page in src/app/(dashboard)/agents/[agentId]/page.tsx
- [x] T034 [US1] Add validation for agent creation (name length, config schema)
- [x] T035 [US1] Add organizational isolation verification in agent queries

**Checkpoint**: At this point, User Story 1 should be fully functional - users can sign up, create agents, and configure them

---

## Phase 4: User Story 5 - Multi-Tenant Data Isolation (Priority: P1) 🎯 MVP

**Goal**: Ensure complete data isolation between organizations - no cross-org data access possible

**Independent Test**: Create agents and conversations for two different organizations and verify that API calls, database queries, and UI views enforce organizational boundaries

**Note**: This user story is implemented alongside US1 in foundational layer, but validation tasks come here

### Implementation for User Story 5

- [x] T036 [P] [US5] Add organizationId index validation in all Convex queries (validateIndexUsage, requireOrganizationId in convex/lib/security.ts)
- [x] T037 [P] [US5] Implement cross-org access prevention in agents.get query (enhanced agents.get with validateIndexUsage and verifyOrganizationFilter)
- [x] T038 [P] [US5] Implement cross-org access prevention in conversations.list query (security utilities ready for Phase 5 implementation)
- [x] T039 [US5] Add automated multi-tenant isolation checks in convex/lib/security.ts (verifyOrganizationFilter runtime checks)
- [x] T040 [US5] Create seed script for multi-org test data in convex/seed.ts (createTestOrganizations, createOrganizationWithAgents, createTestConversation, cleanupTestData)
- [x] T041 [US5] Verify WorkOS session extraction returns correct organizationId (enhanced requireAuth with validation and format checks)
- [x] T042 [US5] Add logging for all authentication and authorization events (logSecurityEvent integrated in auth.ts for all auth operations)

**Checkpoint**: Multi-tenant isolation verified - organizations cannot access each other's data

---

## Phase 5: User Story 2 - End-User Has Conversation with Agent (Priority: P1) 🎯 MVP

**Goal**: Enable end-users to have conversations with deployed agents via Telegram, with responses generated according to agent configuration and conversation history persisted

**Independent Test**: Deploy an agent, send messages as an end-user via Telegram, receive AI-generated responses, and verify conversation history persists across sessions

### Authentication Integration (Prerequisites)

**IMPORTANT**: These tasks must be completed first to enable authenticated Convex queries from the UI.

- [x] T043a [US2] Create custom JWT token generation in /api/auth/callback
  - Mint custom JWT with WorkOS session claims (userId, organizationId, email)
  - Sign JWT with secret key (JWT_SECRET_KEY env var)
  - Include standard claims: sub, iat, exp, iss
  - Return JWT to client via convex_jwt cookie

- [x] T043b [US2] Update ConvexClientProvider to use custom JWT
  - Modified useWorkOSAuth hook to fetch JWT from /api/auth/session
  - Returns JWT in fetchAccessToken callback
  - Removed temporary hardcoded organizationId fallback from convex/agents.ts

- [x] T043c [US2] Configure Convex to validate custom JWT
  - Simplified approach: Convex validates JWT via ConvexProviderWithAuth
  - JWT includes all required claims (sub, orgId, email)
  - Verified ctx.auth.getUserIdentity() returns correct claims

### Convex Queries and Mutations for User Story 2

- [x] T044 [P] [US2] Implement conversations.list query in convex/conversations.ts
- [x] T045 [P] [US2] Implement conversations.get query in convex/conversations.ts
- [x] T046 [US2] Implement conversations.create mutation in convex/conversations.ts
- [x] T047 [P] [US2] Implement conversations.close mutation in convex/conversations.ts
- [x] T048 [P] [US2] Implement messages.create mutation in convex/messages.ts
- [x] T049 [US2] Implement messages.sendAgentResponse mutation in convex/messages.ts (integrated with LangChain)
- [x] T050 [US2] Implement LangChain orchestrator in convex/langchain/orchestrator.ts (calls OpenRouter)
- [x] T051 [US2] Implement conversation memory management in convex/langchain/memory.ts
- [x] T052 [US2] Implement agent config loader for LangChain in convex/langchain/config-loader.ts
- [x] T053 [US2] Implement Telegram webhook HTTP action in convex/telegram.ts
- [x] T054 [US2] Implement Telegram adapter (send/receive messages) in convex/lib/telegram-client.ts
- [x] T055 [US2] Add message routing logic (determine which agent to use) in convex/telegram.ts
- [x] T056 [US2] Add conversation context loading (last N messages) in convex/langchain/memory.ts (already implemented)
- [x] T057 [US2] Integrate LangSmith tracing in LangChain orchestrator (automatic when LANGCHAIN_TRACING_V2=true)
- [x] T058 [US2] Add error handling for AI model failures (fallback messages in orchestrator.ts)
- [x] T059 [US2] Add error handling for Telegram API failures (implemented in telegram-client.ts)
- [x] T060 [US2] Implement message delivery status tracking (implemented in messages.ts)
- [x] T061 [US2] Add conversation reopening logic (closed → active on new message in messages.ts)
- [x] T062 [P] [US2] Create conversation list component in src/components/conversations/ConversationList.tsx
- [x] T063 [P] [US2] Create message thread component in src/components/conversations/MessageThread.tsx
- [x] T064 [P] [US2] Create conversation filters component in src/components/conversations/ConversationFilters.tsx
- [x] T065 [US2] Create conversations page in src/app/(dashboard)/conversations/page.tsx
- [x] T066 [US2] Create conversation detail page in src/app/(dashboard)/conversations/[conversationId]/page.tsx

**Checkpoint**: End-users can have full conversations with agents via Telegram, with context persistence

---

## Phase 6: User Story 3 - Agent Creator Customizes Agent Behavior (Priority: P2)

**Goal**: Enable agent creators to refine agent configuration after initial deployment (templates, rules, personality, language changes)

**Independent Test**: Modify an existing agent's configuration and verify that new conversations reflect the updated behavior while old conversations remain unchanged

### Implementation for User Story 3

- [x] T066 [P] [US3] Add custom rules editor to ConfigEditor component in src/components/agents/ConfigEditor.tsx
- [x] T067 [P] [US3] Add response templates editor to ConfigEditor component
- [x] T068 [P] [US3] Add personality traits editor to ConfigEditor component
- [x] T069 [US3] Add model selection dropdown with OpenRouter models in ConfigEditor component
- [x] T070 [US3] Implement config version history display in agent details page
- [x] T071 [US3] Add config rollback functionality in convex/agents.ts
- [x] T072 [US3] Add config validation for business rules (time restrictions, allowed actions)
- [x] T073 [US3] Add config schema validation with Zod in convex/lib/validation.ts
- [x] T074 [US3] Update LangChain orchestrator to apply custom rules from config
- [x] T075 [US3] Update LangChain orchestrator to use response templates from config
- [x] T076 [US3] Add config change audit logging in convex/agents.ts
- [x] T077 [US3] Add notification for active conversations when config changes

**Checkpoint**: ✅ Agent creators can fully customize agent behavior with versioning and rollback

---

## Phase 7: User Story 4 - Agent Creator Monitors Agent Performance (Priority: P2)

**Goal**: Enable agent creators to view conversation history, filter conversations, and see performance metrics (response times, conversation counts)

**Independent Test**: Create multiple conversations with different outcomes and verify that metrics, filters, and conversation playback work correctly

### Implementation for User Story 4

- [x] T078 [P] [US4] Implement admin.getOrganizationStats query in convex/admin.ts
- [x] T079 [P] [US4] Add metrics aggregation for agent performance in convex/agents.ts
- [x] T080 [US4] Add conversation count tracking (update on message creation)
- [x] T081 [US4] Add average response time calculation (update on agent response)
- [x] T082 [US4] Implement date range filtering for conversations in convex/conversations.ts
- [x] T083 [P] [US4] Implement customer filtering for conversations in convex/conversations.ts
- [x] T084 [P] [US4] Implement pagination for conversation list in convex/conversations.ts
- [x] T085 [US4] Create agent dashboard page in src/app/(dashboard)/agents/[agentId]/dashboard/page.tsx
- [x] T086 [P] [US4] Build metrics summary component in src/components/agents/MetricsSummary.tsx
- [x] T087 [P] [US4] Build conversation playback component in src/components/conversations/ConversationPlayback.tsx
- [x] T088 [US4] Add LangSmith trace link display in conversation details
- [x] T089 [US4] Add conversation export functionality (CSV/JSON)
- [x] T090 [US4] Add performance charts (response time over time, conversation volume)

**Checkpoint**: ✅ Agent creators have full visibility into agent performance and conversation history

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T091 [P] Implement 90-day retention cleanup cron job in convex/crons.ts
- [ ] T092 [P] Add rate limiting for Telegram webhook (10 msg/sec per user) in convex/telegram.ts
- [ ] T093 [P] Add comprehensive error logging across all Convex functions
- [ ] T094 Add performance monitoring and latency tracking
- [ ] T095 [P] Create settings page in src/app/(dashboard)/settings/page.tsx
- [ ] T096 [P] Add user profile management (name, email update)
- [ ] T097 Add agent channel configuration UI (enable/disable Telegram)
- [ ] T098 Add Telegram bot token configuration in agent settings
- [ ] T099 [P] Create quickstart validation script in scripts/validate-quickstart.ts
- [ ] T100 [P] Add environment variable validation on startup
- [ ] T101 Code cleanup and refactoring for production readiness
- [ ] T102 Security hardening (input sanitization, XSS prevention)
- [ ] T103 [P] Update documentation in README.md with deployment instructions
- [ ] T104 Add production deployment configuration for Vercel
- [ ] T105 Add production deployment configuration for Convex
- [ ] T106 Run full quickstart.md validation end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3, P1)**: Depends on Foundational phase completion
- **User Story 5 (Phase 4, P1)**: Implemented alongside US1 foundational work - validation tasks depend on US1
- **User Story 2 (Phase 5, P1)**: Depends on Foundational + US1 completion (needs agents to exist)
- **User Story 3 (Phase 6, P2)**: Depends on Foundational + US1 completion (needs agents to customize)
- **User Story 4 (Phase 7, P2)**: Depends on Foundational + US1 + US2 completion (needs conversations to monitor)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### MVP Scope (P1 Stories Only)

**Minimum viable product consists of**:
- Phase 1: Setup
- Phase 2: Foundational
- Phase 3: User Story 1 (Agent creation)
- Phase 4: User Story 5 (Multi-tenant isolation)
- Phase 5: User Story 2 (Conversations)

**MVP delivers**: Authenticated users can create agents, configure them, and have end-to-end conversations via Telegram with full multi-tenant isolation. This is a fully functional AI agent platform.

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 5 (P1)**: Foundational validation - no dependencies, runs parallel with US1
- **User Story 2 (P1)**: Requires US1 (agents must exist to have conversations)
- **User Story 3 (P2)**: Requires US1 (agents must exist to customize)
- **User Story 4 (P2)**: Requires US1 + US2 (agents and conversations must exist to monitor)

### Within Each User Story

- Convex queries/mutations before UI components
- LangChain orchestration before Telegram integration (US2)
- Core implementation before error handling
- Story complete before moving to next priority

### Parallel Opportunities

**Phase 1 (Setup)**: All tasks marked [P] can run in parallel
**Phase 2 (Foundational)**: T008-T017 can run in parallel (different files)
**Phase 3 (US1)**:
  - T018-T019 (queries) in parallel
  - T020-T023 (mutations) can run after queries
  - T024-T025 (auth pages) in parallel
  - T030-T032 (components) in parallel
**Phase 5 (US2)**:
  - T043-T044 (queries) in parallel
  - T046-T047 (mutations) in parallel
  - T061-T063 (components) in parallel

---

## Parallel Example: Foundational Phase

```bash
# Launch all foundational components together:
Task: "Implement WorkOS authentication helper in convex/auth.ts"
Task: "Create Convex client setup in src/lib/convex.ts"
Task: "Create WorkOS client setup in src/lib/workos.ts"
Task: "Setup LangSmith environment configuration"
Task: "Setup OpenRouter configuration in convex/lib/openrouter-config.ts"
Task: "Implement base error handling utilities in convex/lib/errors.ts"
Task: "Create shared UI components in src/components/ui/"
```

## Parallel Example: User Story 1

```bash
# Launch all queries for User Story 1 together:
Task: "Implement agents.list query in convex/agents.ts"
Task: "Implement agents.get query in convex/agents.ts"

# Launch all auth pages together:
Task: "Create signup page in src/app/(auth)/signup/page.tsx"
Task: "Create login page in src/app/(auth)/login/page.tsx"

# Launch all components together:
Task: "Build AgentForm component in src/components/agents/AgentForm.tsx"
Task: "Build AgentCard component in src/components/agents/AgentCard.tsx"
Task: "Build ConfigEditor component in src/components/agents/ConfigEditor.tsx"
```

---

## Implementation Strategy

### MVP First (P1 Stories Only)

1. Complete Phase 1: Setup (T001-T006)
2. Complete Phase 2: Foundational (T007-T017) - CRITICAL blocker
3. Complete Phase 3: User Story 1 (T018-T035) - Agent creation
4. Complete Phase 4: User Story 5 (T036-T042) - Multi-tenant isolation validation
5. Complete Phase 5: User Story 2 (T043-T065) - Conversations
6. **STOP and VALIDATE**: Test all P1 stories independently
7. Deploy MVP and demo

**MVP Task Count**: 65 tasks (T001-T065)

### Incremental Delivery

1. Complete Setup + Foundational (T001-T017) → Foundation ready
2. Add User Story 1 (T018-T035) → Test independently → MVP agent creation ✅
3. Add User Story 5 (T036-T042) → Validate isolation → Security verified ✅
4. Add User Story 2 (T043-T065) → Test independently → Full MVP with conversations ✅
5. **DEPLOY MVP** (65 tasks complete)
6. Add User Story 3 (T066-T077) → Test independently → Advanced customization
7. Add User Story 4 (T078-T090) → Test independently → Full monitoring
8. Polish (T091-T106) → Production ready

Each story adds value without breaking previous stories.

### Parallel Team Strategy

With multiple developers:

1. **All team**: Complete Setup + Foundational together (T001-T017)
2. **Once Foundational is done**:
   - Developer A: User Story 1 - Agent Creation (T018-T035)
   - Developer B: User Story 5 - Multi-tenant validation (T036-T042) + assist with US1 foundational
3. **After US1 complete**:
   - Developer A: User Story 2 - Conversations (T043a-T066) - includes JWT auth integration
   - Developer B: User Story 3 - Customization (T067-T078)
   - Developer C: User Story 4 - Monitoring (T079-T091)
4. **All team**: Polish and production readiness (T092-T107)

---

## Task Count Summary

- **Phase 1 (Setup)**: 6 tasks
- **Phase 2 (Foundational)**: 11 tasks (⚠️ BLOCKS all stories)
- **Phase 3 (US1 - P1)**: 18 tasks 🎯
- **Phase 4 (US5 - P1)**: 7 tasks 🎯
- **Phase 5 (US2 - P1)**: 26 tasks 🎯 (includes 3 JWT auth tasks)
- **Phase 6 (US3 - P2)**: 12 tasks
- **Phase 7 (US4 - P2)**: 13 tasks
- **Phase 8 (Polish)**: 16 tasks

**Total**: 109 tasks

**MVP (P1 only)**: 68 tasks (Phases 1-5)
**Full Feature (P1 + P2)**: 109 tasks (All phases)

---

## Parallel Opportunities Identified

- **17 tasks** can run in parallel within Phase 2 (Foundational)
- **12 tasks** can run in parallel within Phase 3 (US1)
- **6 tasks** can run in parallel within Phase 4 (US5)
- **15 tasks** can run in parallel within Phase 5 (US2)
- **8 tasks** can run in parallel within Phase 6 (US3)
- **10 tasks** can run in parallel within Phase 7 (US4)
- **14 tasks** can run in parallel within Phase 8 (Polish)

**Total parallelizable**: 82 tasks (~77% can run in parallel within their phase)

---

## Notes

- [P] tasks = different files, no dependencies within phase
- [Story] label maps task to specific user story for traceability (US1-US5)
- Each user story should be independently completable and testable
- Tests are NOT included per spec (no explicit testing requirement)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Suggested MVP scope: Phases 1-5 (User Stories 1, 5, and 2 - all P1)
- P2 stories (US3, US4) add value but not required for initial launch

---

## Success Criteria Validation

After completing MVP (Phases 1-5), verify spec.md success criteria:

- **SC-001**: Agent creators can create first agent within 10 minutes (US1: T018-T035)
- **SC-002**: End-users receive responses within 3 seconds (US2: T049 LangChain orchestrator)
- **SC-003**: 99.9% message persistence (US2: T047, T048 message storage)
- **SC-004**: Dashboard loads in <2 seconds (US1: T028 agent list page)
- **SC-005**: Multi-tenant isolation verified (US5: T036-T042)
- **SC-006**: 100 concurrent conversations supported (US2: Convex auto-scaling)
- **SC-007**: Config changes apply immediately (US3: T021 updateConfig mutation)
- **SC-008**: 95% conversations without errors (US2: T057, T058 error handling)

All success criteria mappable to specific tasks ✅
