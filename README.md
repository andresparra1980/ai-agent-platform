# AI Agent Platform Core

Multi-tenant AI agent platform enabling businesses to create, configure, and deploy conversational agents for customer support, sales, and other use cases.

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Yarn package manager
- Convex account (free tier)
- WorkOS account (free tier)
- OpenRouter API key
- Telegram bot token (for messaging)
- LangSmith account (optional, for observability)

### Installation

```bash
# Install dependencies
yarn install

# Copy environment variables template
cp .env.example .env.local

# Fill in required environment variables in .env.local
```

### Environment Setup

Edit `.env.local` with your credentials:

```bash
# Convex (get from: https://dashboard.convex.dev)
CONVEX_DEPLOYMENT=https://your-deployment.convex.cloud
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# WorkOS (get from: https://dashboard.workos.com)
WORKOS_API_KEY=sk_live_...
NEXT_PUBLIC_WORKOS_CLIENT_ID=client_...
WORKOS_REDIRECT_URI=http://localhost:3000/auth/callback

# OpenRouter (get from: https://openrouter.ai)
OPENROUTER_API_KEY=sk-or-v1-...

# LangSmith (optional, get from: https://smith.langchain.com)
LANGSMITH_API_KEY=lsv2_pt_...
LANGSMITH_TRACING=true

# Telegram (get from: @BotFather)
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
TELEGRAM_WEBHOOK_SECRET=your-random-secret

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Initialize Convex

```bash
# Login to Convex
npx convex login

# Initialize Convex project (creates deployment)
npx convex dev --once

# This will:
# - Create a new Convex deployment
# - Update .env.local with CONVEX_DEPLOYMENT URL
# - Deploy schema and functions
```

### Run Development Server

```bash
# Start Convex in dev mode (keep running in one terminal)
npx convex dev

# Start Next.js dev server (in another terminal)
yarn dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
convex-workos-test/
├── convex/               # Convex backend functions
│   ├── schema.ts         # Database schema (6 tables)
│   ├── agents.ts         # Agent CRUD operations
│   ├── conversations.ts  # Conversation management
│   ├── messages.ts       # Message handling
│   ├── telegram.ts       # Telegram webhook handler
│   ├── langchain/        # LangChain AI orchestration
│   │   ├── orchestrator.ts
│   │   ├── memory.ts
│   │   └── config-loader.ts
│   └── lib/              # Shared utilities
│       ├── telegram-client.ts
│       └── messaging-adapter.ts
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── (auth)/       # Authentication pages
│   │   └── (dashboard)/  # Protected dashboard
│   ├── components/       # React components
│   │   ├── agents/
│   │   └── conversations/
│   └── lib/              # Client utilities
│       ├── convex.ts
│       └── workos.ts
├── tests/                # Test files
├── specs/                # Feature specifications
│   └── 001-as-per-the/
│       ├── spec.md       # User stories
│       ├── plan.md       # Implementation plan
│       ├── data-model.md # Database design
│       └── tasks.md      # Task breakdown
└── .env.example          # Environment variables template
```

## 🏗️ Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript 5
- **Backend**: Convex (serverless BaaS)
- **Authentication**: WorkOS (multi-tenant auth)
- **AI Orchestration**: LangChain + OpenRouter (100+ LLM models)
- **Observability**: LangSmith
- **Messaging**: Telegram Bot API (MVP), modular for WhatsApp expansion

## 📋 Development Workflow

### Phase Status

- ✅ **Phase 1**: Setup - Complete
- 🔄 **Phase 2**: Foundational (next)
- ⏳ **Phase 3**: User Story 1 - Agent Creation
- ⏳ **Phase 4**: User Story 5 - Multi-tenant Isolation
- ⏳ **Phase 5**: User Story 2 - Conversations
- ⏳ **Phase 6**: User Story 3 - Customization
- ⏳ **Phase 7**: User Story 4 - Monitoring

### Implementation Tasks

See `specs/001-as-per-the/tasks.md` for detailed task breakdown (106 tasks total).

**MVP Scope** (65 tasks): Phases 1-5 deliver fully functional platform with:
- User authentication and multi-tenant isolation
- Agent creation and configuration
- End-to-end conversations via Telegram
- AI-powered responses with memory persistence

## 🧪 Testing

```bash
# Run linter
yarn lint

# Run tests (coming in Phase 8)
yarn test
```

## 📖 Documentation

- **Feature Spec**: `specs/001-as-per-the/spec.md` - User stories and requirements
- **Implementation Plan**: `specs/001-as-per-the/plan.md` - Architecture and tech decisions
- **Data Model**: `specs/001-as-per-the/data-model.md` - Database schema
- **API Contracts**: `specs/001-as-per-the/contracts/convex-api.md` - Function signatures
- **Quickstart Guide**: `specs/001-as-per-the/quickstart.md` - End-to-end setup
- **Tasks**: `specs/001-as-per-the/tasks.md` - Implementation breakdown

## 🎯 Success Criteria (MVP)

- ✅ Agent creators can create first agent within 10 minutes
- ✅ End-users receive AI responses within 3 seconds
- ✅ 99.9% message persistence
- ✅ Dashboard loads in <2 seconds
- ✅ Multi-tenant isolation verified (zero cross-org data leaks)
- ✅ 100+ concurrent conversations supported
- ✅ Config changes apply immediately

## 🔐 Security

- Multi-tenant isolation at database level (organizationId partition key)
- WorkOS authentication on all protected routes
- Environment variables for all secrets
- Input validation with Zod schemas
- HTTPS for all API calls

## 🚢 Deployment

### Vercel (Next.js)

```bash
# Install Vercel CLI
yarn global add vercel

# Deploy to production
vercel deploy --prod
```

### Convex (Backend)

```bash
# Deploy to production
npx convex deploy --prod

# Update environment variables in Convex dashboard
```

## 📝 License

Private - AI Agent Platform MVP

## 🤝 Contributing

See `specs/001-as-per-the/tasks.md` for current implementation status.
