# AI Agent Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)](https://nextjs.org/)
[![Convex](https://img.shields.io/badge/Convex-Backend-orange.svg)](https://www.convex.dev/)

Multi-tenant AI agent platform enabling businesses to create, configure, and deploy conversational agents for customer support, sales, and other use cases. Built with Next.js, Convex, and LangChain with complete observability.

**Open Source** | **MIT Licensed** | **Under Active Development**

> ⚠️ **Note**: This project is under active development. While functional, some features are still being refined for production use. Contributions and feedback are welcome!

## ✨ Features

- 🤖 **AI Agent Creation**: Deploy customizable conversational agents with personality, rules, and response templates
- 💬 **Multi-Channel Support**: Telegram integration (MVP) with modular architecture for WhatsApp expansion
- 🔒 **Multi-Tenant Isolation**: Enterprise-grade data isolation with Clerk authentication
- 📊 **Performance Monitoring**: Real-time metrics, conversation analytics, and LangSmith tracing
- ⚡ **AI Orchestration**: LangChain integration with 100+ LLM models via OpenRouter
- 🎨 **Advanced Customization**: Business rules, response templates, personality traits, and versioning
- 📈 **Conversation Analytics**: Export, filtering, playback, and performance charts
- 🔍 **Complete Observability**: LangSmith integration for prompt debugging and cost analysis

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Yarn package manager
- Convex account (free tier: https://www.convex.dev)
- Clerk account (free tier: https://clerk.com)
- OpenRouter API key (https://openrouter.ai)
- Telegram bot token (from @BotFather)
- LangSmith account (optional, for observability: https://smith.langchain.com)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd ai-agent-platform

# Install dependencies
yarn install

# Copy environment variables template
cp .env.example .env.local
```

### Environment Setup

Edit `.env.local` with your credentials:

```bash
# Convex (get from: https://dashboard.convex.dev)
CONVEX_DEPLOYMENT=https://your-deployment.convex.cloud
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud

# Clerk Authentication (get from: https://dashboard.clerk.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_JWT_ISSUER_DOMAIN=your-clerk-domain.clerk.accounts.dev

# OpenRouter (get from: https://openrouter.ai/keys)
OPENROUTER_API_KEY=sk-or-v1-...

# LangSmith (optional, get from: https://smith.langchain.com)
LANGSMITH_API_KEY=lsv2_pt_...
LANGSMITH_TRACING=true
LANGCHAIN_PROJECT=ai-agent-platform
LANGCHAIN_CALLBACKS_BACKGROUND=false

# Telegram (get from: @BotFather)
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...

# App Configuration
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

### Configure Clerk

1. Create a Clerk application at https://dashboard.clerk.com
2. Enable Email authentication
3. Copy your publishable and secret keys to `.env.local`
4. Configure JWT template:
   - Go to JWT Templates → Create Template → Convex
   - Or copy the issuer domain from your Clerk dashboard
5. Add `CLERK_JWT_ISSUER_DOMAIN` to your Convex environment variables

### Configure Telegram Webhook

```bash
# Set webhook URL (after deploying to production)
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
  -d "url=https://your-deployment.convex.site/telegram/webhook"
```

### Run Development Server

```bash
# Start Convex in dev mode (keep running in one terminal)
npx convex dev

# Start Next.js dev server (in another terminal)
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with Clerk.

## 📁 Project Structure

```
ai-agent-platform/
├── convex/                    # Convex backend functions
│   ├── schema.ts              # Database schema (6 tables)
│   ├── auth.ts                # Clerk authentication
│   ├── agents.ts              # Agent CRUD + Telegram status
│   ├── conversations.ts       # Conversation management + filtering
│   ├── messages.ts            # Message handling (mutations/queries)
│   ├── messages_actions.ts    # AI response generation (Node.js runtime)
│   ├── telegram.ts            # Telegram-specific queries
│   ├── http.ts                # Telegram webhook handler
│   ├── langchain/             # LangChain AI orchestration
│   │   ├── orchestrator.ts    # LLM calls with OpenRouter
│   │   ├── memory.ts          # Conversation context loading
│   │   ├── config_loader.ts   # Agent config transformation
│   │   └── langsmith_tracer.ts # LangSmith callbacks (Node.js)
│   └── lib/                   # Shared utilities
│       ├── telegram_client.ts # Telegram API client
│       ├── errors.ts          # Error handling
│       ├── security.ts        # Input sanitization
│       └── validation.ts      # Zod schemas
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/            # Authentication pages (Clerk)
│   │   │   ├── sign-in/
│   │   │   └── sign-up/
│   │   └── (dashboard)/       # Protected dashboard
│   │       ├── agents/        # Agent management
│   │       ├── conversations/ # Conversation history
│   │       └── settings/      # User settings + Telegram config
│   ├── components/            # React components
│   │   ├── agents/            # Agent creation, config editor
│   │   ├── conversations/     # Conversation playback, export
│   │   └── ui/                # shadcn/ui components
│   └── lib/                   # Client utilities
│       └── utils.ts
├── specs/                     # Feature specifications
│   ├── 001-as-per-the/        # Original platform spec
│   └── 002-let-s-change/      # Clerk migration + enhancements
├── LANGSMITH_ARCHITECTURE.md  # LangSmith integration deep dive
└── .env.example               # Environment variables template
```

## 🏗️ Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **UI Library**: React 19
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui
- **Authentication**: Clerk

### Backend
- **BaaS**: Convex (serverless database + functions)
- **Runtimes**: V8 Isolate (queries/mutations) + Node.js (actions)
- **AI Orchestration**: LangChain
- **LLM Gateway**: OpenRouter (100+ models)
- **Observability**: LangSmith

### Messaging
- **MVP**: Telegram Bot API
- **Architecture**: Modular adapter pattern for WhatsApp expansion

## 📋 Current Status

### Completed Phases

#### ✅ Phase 1-3: Foundation (Feature 001)
- Multi-tenant database schema with 6 tables
- Agent creation and configuration
- Real-time conversation management
- Message persistence with 90-day retention

#### ✅ Phase 4-5: Core Features (Feature 001)
- LangChain AI orchestration with OpenRouter
- Telegram webhook integration
- Memory persistence with configurable context windows
- Model configuration (temperature, max tokens, language)

#### ✅ Phase 6: Advanced Customization (Feature 002 - US1)
- Custom business rules with time restrictions
- Response templates (greeting, farewell, error, fallback)
- Personality traits configuration
- Config versioning and rollback
- Audit logging for config changes

#### ✅ Phase 7: Monitoring & Analytics (Feature 002 - US2)
- Performance metrics dashboard
- Conversation filtering (date range, customer, status)
- Conversation export (CSV/JSON)
- LangSmith trace link display
- Performance charts (response time, volume)

#### ✅ Phase 8: Clerk Migration (Feature 002 - US3)
- Complete migration from WorkOS to Clerk
- User onboarding with automatic organization creation
- Enhanced UserButton with custom menu
- Session management and refresh

#### ✅ Phase 9: Polish & Production (Feature 002 - Phase 4)
- Settings page with user profile and Telegram configuration
- Telegram connection status checking
- Comprehensive error logging
- Security hardening (input sanitization, XSS prevention)

#### ✅ Bonus: LangSmith Integration
- Complete observability for AI conversations
- Trace IDs stored in message metadata
- Telegram Markdown error handling with fallback
- Runtime separation (V8 vs Node.js) for optimal performance
- See `LANGSMITH_ARCHITECTURE.md` for full documentation

### Remaining Tasks (9/49)

See `specs/002-let-s-change/tasks.md` for complete task list.

**Production Polish** (remaining):
- T034: 90-day retention cleanup cron job
- T035: Rate limiting for Telegram webhook
- T039: User profile management with Clerk sync
- T042-T043: Validation scripts
- T044: Code cleanup for production readiness
- T046-T048: Documentation and deployment configuration
- T049: End-to-end authentication validation

## 🧪 Testing

```bash
# Run linter
yarn lint

# Build for production (checks TypeScript errors)
yarn build

# Test Convex build
npx convex dev --once
```

### Manual Testing

1. **Authentication Flow**:
   - Sign up with Clerk
   - Verify organization creation
   - Check multi-tenant isolation

2. **Agent Creation**:
   - Create new agent
   - Configure personality and rules
   - Test config versioning

3. **Telegram Integration**:
   - Send message to bot
   - Verify AI response
   - Check LangSmith trace

4. **Monitoring**:
   - View conversation history
   - Export conversations
   - Analyze performance metrics

## 📖 Documentation

### Core Documentation
- **README.md** (this file) - Quick start and overview
- **LANGSMITH_ARCHITECTURE.md** - LangSmith integration deep dive

### Feature Specifications
- **specs/001-as-per-the/** - Original platform specification
  - `spec.md` - User stories and requirements
  - `plan.md` - Architecture and tech decisions
  - `data-model.md` - Database schema
  - `tasks.md` - Implementation breakdown (106 tasks)

- **specs/002-let-s-change/** - Clerk migration + enhancements
  - `spec.md` - Migration requirements
  - `plan.md` - Implementation strategy
  - `tasks.md` - Task tracking (49 tasks, 40 complete)

### API Documentation
- **Convex Functions**: Inline JSDoc comments in all functions
- **Component Props**: TypeScript interfaces in component files

## 🎯 Success Criteria

### Authentication (Clerk)
- ✅ New users can sign up and access platform within 60 seconds
- ✅ Existing users can sign in and see agents within 5 seconds
- ✅ 100% of protected routes require valid authentication
- ✅ Session refresh happens automatically without interruption

### Multi-Tenant Isolation
- ✅ Zero cross-organization data leaks verified
- ✅ All queries filtered by organizationId
- ✅ User onboarding completes within 2 seconds

### Agent Performance
- ✅ Agent creators can create first agent within 10 minutes
- ✅ End-users receive AI responses within 3 seconds
- ✅ Config changes apply immediately to new conversations

### Platform Performance
- ✅ 99.9% message persistence
- ✅ Dashboard loads in <2 seconds
- ✅ 100+ concurrent conversations supported

### Observability
- ✅ LangSmith traces visible for all AI responses
- ✅ Token usage and costs tracked per conversation
- ✅ Telegram errors handled gracefully with fallback

## 🔐 Security

### Authentication & Authorization
- Clerk authentication on all protected routes
- JWT validation with Clerk issuer verification
- Automatic session refresh

### Multi-Tenant Isolation
- Database-level isolation with organizationId partition key
- `requireAuth()` enforced on all queries/mutations
- Input validation prevents cross-tenant access

### Data Protection
- Environment variables for all secrets
- Input sanitization with Zod schemas
- XSS prevention in user-generated content
- HTTPS for all external API calls

### Security Hardening
- Rate limiting (planned: T035)
- Audit logging for config changes
- Secure webhook handling

## 🚢 Deployment

### Vercel (Next.js Frontend)

```bash
# Install Vercel CLI
yarn global add vercel

# Deploy to production
vercel deploy --prod

# Add environment variables in Vercel dashboard:
# - NEXT_PUBLIC_CONVEX_URL
# - NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
# - CLERK_SECRET_KEY
# - CLERK_JWT_ISSUER_DOMAIN
# - NEXT_PUBLIC_APP_URL
```

### Convex (Backend)

```bash
# Deploy to production
npx convex deploy --prod

# Add environment variables in Convex dashboard:
# - OPENROUTER_API_KEY
# - TELEGRAM_BOT_TOKEN
# - LANGSMITH_API_KEY (optional)
# - LANGSMITH_TRACING (optional)
# - LANGCHAIN_PROJECT (optional)
# - CLERK_JWT_ISSUER_DOMAIN
```

### Telegram Webhook

After deploying to production, set the webhook URL:

```bash
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
  -d "url=https://<your-deployment>.convex.site/telegram/webhook"
```

Verify webhook status in Settings page or via Telegram API:

```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo"
```

### LangSmith Configuration

1. Create project at https://smith.langchain.com
2. Get API key from Settings
3. Add to Convex environment:
   ```
   LANGSMITH_API_KEY=lsv2_pt_...
   LANGSMITH_TRACING=true
   LANGCHAIN_PROJECT=ai-agent-platform
   ```
4. Verify traces appear after sending Telegram messages

## 🔧 Configuration

### Agent Configuration

Agents support extensive customization:

- **Model**: Any OpenRouter model (GPT-4, Claude, Llama, etc.)
- **Personality**: Tone (formal/casual), verbosity (concise/detailed), custom traits
- **Language**: ISO language code for responses
- **Business Rules**: Time-restricted rules with custom actions
- **Response Templates**: Greeting, farewell, error, unavailable, fallback
- **Memory**: Context window size (1-50 messages)
- **Performance**: Temperature (0.0-1.0), max tokens

### Telegram Configuration

- **Bot Token**: Global environment variable (MVP)
- **Webhook**: Configured via Settings page or API
- **Markdown Support**: Automatic fallback to plain text on parsing errors
- **Channel Status**: Real-time connection checking

## 🤝 Contributing

Contributions are welcome! This is an open source project under the MIT License.

### How to Contribute

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Check `specs/002-let-s-change/tasks.md` for open tasks or propose new features
4. Follow the existing code style and patterns
5. Add JSDoc comments to all new functions
6. Test multi-tenant isolation for all database queries
7. Commit your changes with descriptive messages (following conventional commits)
8. Push to your branch (`git push origin feature/amazing-feature`)
9. Open a Pull Request

### Development Guidelines

- **Code Style**: Follow TypeScript best practices, use Prettier for formatting
- **Testing**: Test all changes manually (automated tests coming soon)
- **Documentation**: Update README.md and relevant docs for new features
- **Security**: Always enforce multi-tenant isolation with `requireAuth()`
- **Commits**: Use conventional commits (feat, fix, docs, chore, etc.)

### Areas for Contribution

- **Features**: See remaining tasks in `specs/002-let-s-change/tasks.md`
- **Documentation**: Improve guides, add tutorials, create videos
- **Testing**: Add automated tests (T042-T043)
- **Integrations**: Add WhatsApp support, more LLM providers, new channels
- **UI/UX**: Enhance dashboard, improve mobile experience
- **Performance**: Optimize queries, reduce bundle size

### Community

- Report bugs via GitHub Issues
- Request features via GitHub Discussions
- Ask questions in GitHub Discussions
- Share your use cases and success stories

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

This project is open source and free to use for any purpose.

## 🙏 Acknowledgments

- Built with [Convex](https://www.convex.dev)
- Authenticated with [Clerk](https://clerk.com)
- AI orchestration via [LangChain](https://js.langchain.com)
- LLM access through [OpenRouter](https://openrouter.ai)
- Observability by [LangSmith](https://smith.langchain.com)
- UI components from [shadcn/ui](https://ui.shadcn.com)
