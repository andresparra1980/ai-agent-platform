<!--
SYNC IMPACT REPORT
==================
Version Change: 1.0.0 → 2.0.0
Change Type: MAJOR (Complete principle redefinition for AI agent platform)
Date: 2025-10-07

Modified Principles:
- I. Spec-Driven Development → Agent-First Development (principle reoriented for AI agent lifecycle)
- II. Test-First Development → Retained but contextualized for agent behavior validation
- III. Observability & Debuggability → Enhanced for agent conversation tracing and debugging
- IV. Simple Integration Patterns → Agent Modularity & Composability (redefined for agent architecture)
- V. Security-First → Enhanced for multi-tenant agent isolation and customer data privacy
- NEW VI. Memory Persistence & Consistency (critical for stateful agent conversations)
- NEW VII. Agent Customizability & Configuration (core platform capability)

Added Sections:
- VI. Memory Persistence & Consistency
- VII. Agent Customizability & Configuration
- Platform-Specific Standards section with agent lifecycle, multi-tenancy, and data isolation requirements

Removed Sections:
- None (expanded from 5 to 7 principles)

Template Consistency Status:
- ✅ .specify/templates/plan-template.md: Updated Constitution Check with all 7 principles
- ⚠️ .specify/templates/spec-template.md: May need agent-specific user story patterns
- ⚠️ .specify/templates/tasks-template.md: Task structure compatible, may benefit from agent-specific examples
- ✅ Other templates: Generic and compatible

Follow-up TODOs:
- Consider adding agent-specific examples to spec-template.md user stories (e.g., "agent creator creates agent", "end-user has conversation")
- Update quickstart/documentation templates when created to reflect agent platform patterns

Rationale for Version 2.0.0:
- MAJOR version bump required: complete redefinition of core principles for AI agent platform
- Previous constitution was generic Convex+WorkOS integration; new constitution is specialized for multi-tenant AI agent SaaS
- Backward incompatible changes: principle IV completely redefined, two new mandatory principles added
- This represents a fundamental shift in project purpose and governance requirements
-->

# AI Agent Platform Constitution

## Core Principles

### I. Agent-First Development

Every feature MUST be designed from the perspective of agent capabilities, lifecycle, and user experience. Agent creation, configuration, deployment, and behavior are the primary product surfaces. All technical decisions MUST prioritize agent functionality, customizability, and reliability.

**Rationale**: This is an AI agent platform where users create and deploy conversational agents. Features that don't enhance agent capabilities, improve agent management, or support end-user conversations with agents miss the core product value.

**Requirements**:
- Agent lifecycle (create → configure → train → deploy → monitor) drives feature planning
- Every user story MUST map to either agent creator experience or end-user conversation experience
- Agent behavior customization takes precedence over general platform features

### II. Test-First Development

Tests MUST be written before implementation code. For each user story, tests validating agent behavior, conversation flows, and data persistence are written first, verified to fail, then implementation proceeds following the red-green-refactor cycle.

**Rationale**: Agent behavior is complex and context-dependent. Test-first development ensures agent responses, memory recall, and configuration changes produce predictable, testable outcomes. Regression prevention is critical for maintaining agent reliability across updates.

**Non-negotiable**: Tests before code. Agent conversation flows MUST be tested end-to-end.

**Agent-specific testing requirements**:
- Conversation flow tests for key agent scenarios
- Memory persistence tests across sessions
- Configuration change tests to verify customization behavior
- Multi-tenant isolation tests to prevent data leakage

### III. Observability & Debuggability

All agent interactions MUST be fully traceable. Every conversation turn, memory retrieval, configuration lookup, and agent decision MUST be logged with structured context. Agent creators MUST be able to debug why an agent responded a particular way.

**Rationale**: AI agent behavior debugging requires visibility into conversation context, memory state, configuration applied, and model decisions. When an agent gives unexpected responses, creators need complete conversation history, memory retrievals, and applied rules to understand and fix behavior.

**Requirements**:
- Structured logging for every conversation turn (agent ID, customer ID, message, response, timestamp)
- Memory retrieval and storage events logged with context
- Configuration changes audited with before/after state
- Error context includes conversation ID, agent ID, customer ID, configuration version
- Agent performance metrics: response time, token usage, conversation success rate

### IV. Agent Modularity & Composability

Agent functionality MUST be built from composable, reusable components. Core capabilities (memory management, conversation handling, configuration application, authentication) MUST be modular to support diverse agent types and use cases.

**Rationale**: Users will create agents for customer support, sales, order taking, and other domains. Each agent type needs different configurations, rules, and behaviors. Modular architecture enables rapid agent type creation without duplicating core infrastructure.

**Rules**:
- Conversation engine separate from memory management
- Configuration system supports arbitrary key-value customization
- Agent types share common infrastructure (auth, storage, logging)
- New agent capabilities added through composition, not modification of core components
- Avoid hard-coding business logic specific to one agent type

### V. Security-First & Multi-Tenant Isolation

Every agent and customer conversation MUST be isolated by tenant boundaries. Authentication and authorization MUST be validated at every entry point. Agent data, customer conversation history, and configuration MUST be tenant-scoped and never leak across organizations.

**Rationale**: This is a multi-tenant SaaS platform where multiple businesses create agents. Each business's agent data, customer conversations, and configuration are confidential. Security failures expose sensitive business data and customer PII across tenants.

**Requirements**:
- All Convex queries and mutations validate WorkOS organization ID
- Agent data scoped by organization (every agent belongs to one org)
- Customer conversation history scoped by (organization, agent, customer)
- WorkOS authentication verified before any data access
- Audit logging for all cross-tenant boundary operations
- Secrets (API keys, model credentials) stored per-tenant with encryption

### VI. Memory Persistence & Consistency

Agent memory (conversation history, customer context, learned preferences) MUST persist reliably across sessions. Memory retrieval MUST be fast, consistent, and scoped correctly (per-agent, per-customer, per-session as configured).

**Rationale**: Agent value depends on remembering customer context. If an agent forgets prior conversations or retrieves wrong customer data, user trust is destroyed. Memory consistency across distributed systems (Convex, AI model context) is non-negotiable.

**Requirements**:
- Customer conversation history persisted in Convex per (organization, agent, customer)
- Agent-level memory (rules, training, configuration) persisted per (organization, agent)
- Memory retrieval scoped by correct granularity (never show customer A's data to customer B)
- Session continuity: customers can resume conversations across devices/time
- Memory size limits and pruning strategies documented per agent type
- Eventual consistency acceptable for analytics; strong consistency required for conversation memory

### VII. Agent Customizability & Configuration

Users MUST be able to fully customize agent behavior through declarative configuration. Agent personality, language, rules, response style, and business logic MUST be configurable without code changes.

**Rationale**: Different businesses have different needs. A restaurant agent needs order-taking rules; a support agent needs troubleshooting scripts. Hard-coded behavior makes the platform unusable for diverse use cases.

**Requirements**:
- Configuration stored as structured data (JSON/YAML) per agent
- Configuration includes: language, personality traits, custom rules, response templates, allowed actions
- Configuration changes take effect immediately for new conversations
- Configuration versioning to support rollback and A/B testing
- UI or API for non-technical users to modify agent configuration
- Validation to prevent invalid configurations breaking agent behavior

## Platform-Specific Standards

### Agent Lifecycle Management

All features MUST respect the agent lifecycle:

1. **Creation**: User defines agent purpose, language, initial configuration
2. **Configuration**: User customizes rules, personality, allowed actions
3. **Training** (future): User provides examples, documents, FAQ to improve agent
4. **Deployment**: Agent becomes available for customer conversations
5. **Monitoring**: User views conversation history, success metrics, error rates
6. **Iteration**: User refines configuration based on observed behavior

Features MUST support incremental deployment (test agent in staging before production).

### Multi-Tenancy Requirements

All data models MUST include organization ID as partition key:

```
agents(organizationId, agentId, ...)
conversations(organizationId, agentId, customerId, ...)
agentConfigs(organizationId, agentId, version, ...)
```

All Convex functions MUST:
- Extract WorkOS organization from authenticated session
- Filter all queries by organizationId
- Reject requests without valid organizationId
- Log all data access with organizationId for audit

### Data Isolation & Privacy

Customer conversation data MUST:
- Be scoped to (organization, agent, customer) triple
- Never be shared across organizations
- Be deletable upon request (GDPR compliance)
- Be encrypted at rest (Convex provides this)
- Have configurable retention policies per organization

Agent configuration MUST:
- Be scoped to (organization, agent)
- Support versioning to track changes over time
- Be exportable/importable for backup and migration

### Development Standards

All code MUST:
- Follow TypeScript strict mode for frontend and Convex functions
- Include inline documentation for agent behavior logic
- Handle error cases explicitly with user-friendly messages
- Use Convex schema migrations (backward compatible)

All features MUST:
- Be broken into independently testable user stories
- Have acceptance criteria defined before implementation
- Include documentation showing end-to-end agent usage

Integration-specific requirements:
- Convex schema MUST support multi-tenant data isolation
- WorkOS webhooks MUST verify signatures and handle organization events
- AI model API calls MUST include rate limiting and cost tracking per organization
- Agent responses MUST be streamed for better UX (where supported)

## Review & Quality Gates

Before any PR is merged, it MUST:
1. Pass all automated tests (conversation flows, memory persistence, multi-tenant isolation)
2. Have verified Constitution Check compliance
3. Include updated documentation if agent behavior or configuration schema changed
4. Demonstrate the user story working end-to-end for both agent creator and end-user

Code reviews MUST verify:
- Adherence to all seven core principles
- Test coverage for agent conversation flows and memory operations
- Multi-tenant isolation at data layer
- Configuration changes don't break existing agents
- No secrets, API keys, or credentials in code
- Observability logging for debugging agent behavior

## Governance

This constitution supersedes all other development practices and agreements. When conflicts arise between this constitution and other documentation, this constitution takes precedence.

### Amendment Process

Amendments require:
1. Documented justification for the change
2. Impact analysis on existing features, agents, and templates
3. Update to constitution version following semantic versioning
4. Sync Impact Report documenting all affected files
5. Validation that dependent templates remain consistent

### Version Policy

- **MAJOR**: Backward incompatible principle removals, redefinitions, or governance changes
- **MINOR**: New principles, sections, or materially expanded guidance
- **PATCH**: Clarifications, wording improvements, non-semantic refinements

### Compliance Review

All PRs MUST verify compliance with this constitution. Violations MUST be:
- Documented in the Complexity Tracking section of plan.md
- Justified with specific user/technical need
- Approved explicitly during review

If a principle cannot be followed, the plan MUST explain why simpler alternatives were insufficient.

**Version**: 2.0.0 | **Ratified**: 2025-10-07 | **Last Amended**: 2025-10-07
