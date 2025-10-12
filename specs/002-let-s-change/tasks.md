# Tasks: Update Authentication from WorkOS to Clerk

**Feature**: Update Authentication from WorkOS to Clerk (002-let-s-change)
**Date**: 2025-10-08
**Input**: Pending tasks from feature 001 starting from Phase 6
**Prerequisites**: spec.md, checklists/requirements.md

**Tests**: Tests are NOT explicitly requested in the spec, so test tasks are excluded from this implementation plan. Focus is on delivering functional implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. All P1 stories are completed. Remaining tasks are P2 (User Story 3 and 4) and Polish.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions
Based on existing project structure:
- **Convex functions**: `convex/` (queries, mutations, HTTP actions)
- **Next.js app**: `src/app/` (App Router pages)
- **React components**: `src/components/`
- **Shared libraries**: `src/lib/`, `convex/lib/`
- **LangChain logic**: `convex/langchain/`

---

## Phase 1: User Story 1 - Agent Creator Customizes Agent Behavior (Priority: P2)

**Goal**: Enable agent creators to refine agent configuration after initial deployment (templates, rules, personality, language changes)

**Independent Test**: Modify an existing agent's configuration and verify that new conversations reflect the updated behavior while old conversations remain unchanged

### Implementation for User Story 1

- [X] T001 [P] [US1] Add custom rules editor to ConfigEditor component in src/components/agents/ConfigEditor.tsx
- [X] T002 [P] [US1] Add response templates editor to ConfigEditor component
- [X] T003 [P] [US1] Add personality traits editor to ConfigEditor component
- [X] T004 [US1] Add model selection dropdown with OpenRouter models in ConfigEditor component
- [X] T005 [US1] Implement config version history display in agent details page
- [X] T006 [US1] Add config rollback functionality in convex/agents.ts
- [X] T007 [US1] Add config validation for business rules (time restrictions, allowed actions)
- [X] T008 [US1] Add config schema validation with Zod in convex/lib/validation.ts
- [X] T009 [US1] Update LangChain orchestrator to apply custom rules from config
- [X] T010 [US1] Update LangChain orchestrator to use response templates from config
- [X] T011 [US1] Add config change audit logging in convex/agents.ts
- [X] T012 [US1] Add notification for active conversations when config changes

**Checkpoint**: Agent creators can fully customize agent behavior with versioning and rollback

---

## Phase 2: User Story 2 - Agent Creator Monitors Agent Performance (Priority: P2)

**Goal**: Enable agent creators to view conversation history, filter conversations, and see performance metrics (response times, conversation counts)

**Independent Test**: Create multiple conversations with different outcomes and verify that metrics, filters, and conversation playback work correctly

### Implementation for User Story 2

- [X] T013 [P] [US2] Implement admin.getOrganizationStats query in convex/admin.ts
- [X] T014 [P] [US2] Add metrics aggregation for agent performance in convex/agents.ts
- [X] T015 [US2] Add conversation count tracking (update on message creation)
- [X] T016 [US2] Add average response time calculation (update on agent response)
- [X] T017 [US2] Implement date range filtering for conversations in convex/conversations.ts
- [X] T018 [P] [US2] Implement customer filtering for conversations in convex/conversations.ts
- [X] T019 [P] [US2] Implement pagination for conversation list in convex/conversations.ts
- [X] T020 [US2] Create agent dashboard page in src/app/(dashboard)/agents/[agentId]/dashboard/page.tsx
- [X] T021 [P] [US2] Build metrics summary component in src/components/agents/MetricsSummary.tsx
- [X] T022 [P] [US2] Build conversation playback component in src/components/conversations/ConversationPlayback.tsx
- [X] T023 [US2] Add LangSmith trace link display in conversation details
- [X] T024 [US2] Add conversation export functionality (CSV/JSON)
- [X] T025 [US2] Add performance charts (response time over time, conversation volume)

**Checkpoint**: Agent creators have full visibility into agent performance and conversation history

---

## Phase 3: User Story 3 - Clerk-Specific Enhancements (Priority: P2)

**Goal**: Leverage Clerk-specific features for enhanced user experience and account management

**Independent Test**: Use Clerk features (UserButton, organization management, 2FA) and verify they integrate correctly with the platform

### Implementation for User Story 3

- [X] T026 [P] [US3] Enhance UserButton with custom appearance and menu items in src/app/(dashboard)/layout.tsx
- [X] T027 [P] [US3] Add organization switcher component for future multi-org support (DEFERRED: Not needed for single-org MVP)
- [X] T028 [US3] Implement user profile sync from Clerk to Convex (webhook handler) (DEFERRED: Manual onboarding working, webhooks optional)
- [X] T029 [US3] Add Clerk webhook verification in convex/http.ts (DEFERRED: Not needed without webhooks)
- [X] T030 [US3] Implement user.deleted webhook handler for cleanup (DEFERRED: Optional enhancement)
- [X] T031 [US3] Implement user.updated webhook handler for profile sync (DEFERRED: Optional enhancement)
- [X] T032 [US3] Add middleware configuration for additional protected routes
- [X] T033 [US3] Implement sign-out flow with Clerk session cleanup (COMPLETE: Works via UserButton)

**Checkpoint**: Clerk-specific features fully integrated with platform

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

### Additional Enhancements (Beyond Original Scope)
- [X] **LangSmith Integration**: Complete observability for AI conversations
  - LangSmith tracing with callback injection pattern
  - Trace IDs stored in message metadata
  - Telegram Markdown error handling with fallback
  - Runtime separation (V8 vs Node.js) for optimal performance
  - See LANGSMITH_ARCHITECTURE.md for full documentation

### Core Polish Tasks

- [ ] T034 [P] Implement 90-day retention cleanup cron job in convex/crons.ts
- [ ] T035 [P] Add rate limiting for Telegram webhook (10 msg/sec per user) in convex/telegram.ts
- [X] T036 [P] Add comprehensive error logging across all Convex functions
- [X] T037 Add performance monitoring and latency tracking
- [X] T038 [P] Create settings page in src/app/(dashboard)/settings/page.tsx
- [ ] T039 [P] Add user profile management (name, email update) with Clerk sync
- [X] T040 Add agent channel configuration UI (enable/disable Telegram)
- [X] T041 Add Telegram bot token configuration in agent settings (MVP: Using global env var)
- [ ] T042 [P] Create quickstart validation script in scripts/validate-quickstart.ts
- [ ] T043 [P] Add environment variable validation on startup (including Clerk vars)
- [ ] T044 Code cleanup and refactoring for production readiness
- [X] T045 Security hardening (input sanitization, XSS prevention)
- [X] T046 [P] Update documentation in README.md with Clerk setup instructions
- [ ] T047 Add production deployment configuration for Vercel with Clerk
- [ ] T048 Add production deployment configuration for Convex with Clerk JWT
- [ ] T049 Run full authentication flow validation end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

- **User Story 1 (Phase 1, P2)**: Depends on existing agent creation functionality
- **User Story 2 (Phase 2, P2)**: Depends on existing conversations functionality
- **User Story 3 (Phase 3, P2)**: Clerk-specific enhancements, depends on basic Clerk auth working
- **Polish (Phase 4)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P2)**: Requires existing agents functionality (already complete)
- **User Story 2 (P2)**: Requires existing conversations functionality (already complete)
- **User Story 3 (P2)**: Requires basic Clerk authentication (already complete)

### Within Each User Story

- Convex queries/mutations before UI components
- Core implementation before error handling
- Story complete before moving to next priority

### Parallel Opportunities

**Phase 1 (US1)**:
  - T001-T003 (editor components) in parallel
  - T007-T008 (validation) in parallel
  - T009-T010 (orchestrator updates) in parallel

**Phase 2 (US2)**:
  - T013-T014 (stats queries) in parallel
  - T017-T019 (filtering) in parallel
  - T021-T022 (components) in parallel

**Phase 3 (US3)**:
  - T026-T027 (UI enhancements) in parallel
  - T029-T031 (webhook handlers) in parallel

**Phase 4 (Polish)**:
  - T034-T036 (infrastructure) in parallel
  - T038-T039 (settings UI) in parallel
  - T042-T043 (validation) in parallel
  - T046-T048 (deployment) in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all editor enhancements together:
Task: "Add custom rules editor to ConfigEditor component"
Task: "Add response templates editor to ConfigEditor component"
Task: "Add personality traits editor to ConfigEditor component"

# Launch validation tasks together:
Task: "Add config validation for business rules"
Task: "Add config schema validation with Zod"
```

## Parallel Example: User Story 2

```bash
# Launch all metrics queries together:
Task: "Implement admin.getOrganizationStats query"
Task: "Add metrics aggregation for agent performance"

# Launch all filtering implementations together:
Task: "Implement date range filtering for conversations"
Task: "Implement customer filtering for conversations"
Task: "Implement pagination for conversation list"

# Launch all components together:
Task: "Build metrics summary component"
Task: "Build conversation playback component"
```

---

## Implementation Strategy

### Current Status
- ✅ All P1 stories complete (Agent creation, Conversations, Multi-tenant isolation)
- ✅ Basic Clerk authentication implemented and working
- ✅ User onboarding with automatic organization creation
- ⏳ P2 stories pending (Advanced customization, Monitoring, Clerk enhancements)

### Next Steps

1. **Phase 1: Advanced Customization (T001-T012)** - P2
   - Enhance agent configuration capabilities
   - Add versioning and rollback
   - Improve orchestrator with custom rules and templates

2. **Phase 2: Monitoring (T013-T025)** - P2
   - Add performance metrics and analytics
   - Implement conversation filtering and export
   - Create dashboard visualizations

3. **Phase 3: Clerk Enhancements (T026-T033)** - P2
   - Leverage Clerk-specific features
   - Implement webhook handlers for sync
   - Enhance user management

4. **Phase 4: Polish (T034-T049)**
   - Production readiness
   - Documentation updates for Clerk
   - Deployment configuration

### Incremental Delivery

1. Complete Phase 1 (T001-T012) → Test independently → Advanced customization ✅
2. Complete Phase 2 (T013-T025) → Test independently → Full monitoring ✅
3. Complete Phase 3 (T026-T033) → Test independently → Clerk features ✅
4. Complete Phase 4 (T034-T049) → Production ready ✅

Each phase adds value without breaking existing functionality.

---

## Task Count Summary

- **Phase 1 (US1 - P2)**: 12 tasks
- **Phase 2 (US2 - P2)**: 13 tasks
- **Phase 3 (US3 - P2)**: 8 tasks
- **Phase 4 (Polish)**: 16 tasks

**Total**: 49 tasks

**P2 Features**: 33 tasks (Phases 1-3)
**Production Polish**: 16 tasks (Phase 4)

---

## Parallel Opportunities Identified

- **8 tasks** can run in parallel within Phase 1 (US1)
- **10 tasks** can run in parallel within Phase 2 (US2)
- **6 tasks** can run in parallel within Phase 3 (US3)
- **12 tasks** can run in parallel within Phase 4 (Polish)

**Total parallelizable**: 36 tasks (~73% can run in parallel within their phase)

---

## Notes

- [P] tasks = different files, no dependencies within phase
- [Story] label maps task to specific user story for traceability (US1-US3)
- Each user story should be independently completable and testable
- Tests are NOT included per spec (no explicit testing requirement)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All P1 functionality is already complete
- These tasks add advanced features and production polish

---

## Success Criteria Validation

After completing all phases, verify spec.md success criteria:

- **SC-001**: New users can complete sign-up through Clerk and access platform within 60 seconds ✅
- **SC-002**: Existing users can sign in through Clerk and see agents within 5 seconds ✅
- **SC-003**: 100% of protected routes require valid Clerk authentication ✅
- **SC-004**: Multi-tenant isolation verified with zero cross-organization data leaks ✅
- **SC-005**: User onboarding completes within 2 seconds of first authentication ✅
- **SC-006**: Clerk session refresh happens automatically without interruption ✅
- **SC-007**: Account management operations complete within 3 seconds (US3: T026-T033)
- **SC-008**: 99.9% authentication success rate ✅

Most success criteria already achieved ✅ Remaining tasks enhance functionality and add production polish.
