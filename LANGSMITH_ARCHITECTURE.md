# LangSmith Integration & AI Agent Architecture

## Overview

This document explains how the AI Agent Platform integrates LangSmith for observability and tracing of LLM conversations, along with the overall system architecture.

## Complete Flow: User Message → AI Response → Observability

```
┌─────────────────────────────────────────────────────────────────┐
│  1. TELEGRAM BOT                                                │
│     User sends: "Hello, how are you?"                           │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  2. WEBHOOK (convex/http.ts)                                    │
│     • Receives POST from Telegram                               │
│     • Extracts: chatId, userId, messageText                     │
│     • Finds agent associated with the bot                       │
│     • Creates/updates conversation in DB                        │
│     • Saves user message                                        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  3. ACTION (convex/messages_actions.ts) 🔧 "use node"          │
│     • Loads conversation context                                │
│     • Loads agent configuration (prompts, personality)          │
│     • 🎯 Builds LangSmith callbacks                             │
│     • Calls AI orchestrator                                     │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  4. ORCHESTRATOR (convex/langchain/orchestrator.ts)            │
│     • Builds system prompt with agent rules                     │
│     • Converts history to LangChain format                      │
│     • Calls OpenRouter (LLM) with callbacks                     │
│     • 📊 LangSmith automatically captures:                      │
│       - Input (messages)                                        │
│       - Output (response)                                       │
│       - Tokens used                                             │
│       - Latency                                                 │
│       - Model used                                              │
│     • Returns response + traceId                                │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  5. SAVE RESPONSE                                               │
│     • Saves agent message to DB                                 │
│     • Updates conversation metrics                              │
│     • Stores metadata: tokens, latency, traceId                 │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  6. SEND TO TELEGRAM                                            │
│     • Attempts to send with Markdown                            │
│     • If parsing fails, retries as plain text                   │
│     • Updates deliveryStatus in DB                              │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  7. LANGSMITH DASHBOARD 📊                                      │
│     • Shows complete conversation trace                         │
│     • User feedback                                             │
│     • Prompt debugging                                          │
│     • Cost analysis                                             │
└─────────────────────────────────────────────────────────────────┘
```

---

## Key Components

### 1. Runtime Separation (V8 vs Node.js)

Convex supports two runtime environments:

```typescript
// ❌ V8 Isolate Runtime (mutations/queries)
// - Faster, instant cold starts
// - NO access to Node.js APIs
// - CANNOT use AsyncLocalStorage (required by LangSmith)

// ✅ Node.js Runtime (actions with "use node")
// - Full access to Node.js APIs
// - Can use LangSmith, filesystem, etc.
// - Slightly slower cold starts
```

**Why this matters for LangSmith:**
LangSmith uses `AsyncLocalStorage` from `node:async_hooks` to track context across async operations. This is ONLY available in Node.js runtime, not in V8 isolates.

### 2. LangSmith Callbacks (Observer Pattern)

```typescript
// convex/langchain/langsmith_tracer.ts
"use node";  // CRITICAL: Marks file for Node.js runtime

export async function buildLangSmithCallbacks() {
  const langsmithCallbacks = await getLangchainCallbacks();
  const runCollector = new RunCollectorCallbackHandler();
  return [...langsmithCallbacks, runCollector];
}
```

**What callbacks automatically capture:**
- 🔍 **Input**: System prompt + history + new message
- 💬 **Output**: LLM response
- ⚡ **Performance**: Latency, tokens (prompt + completion)
- 🏷️ **Metadata**: Model used, temperature, configuration
- 🔗 **Relationships**: Groups all calls from a conversation

### 3. Callback Injection Pattern

Instead of importing LangSmith directly in the orchestrator (which would cause bundling errors), we use dependency injection:

```typescript
// ❌ BAD: Import LangSmith in orchestrator
import { getLangchainCallbacks } from "langsmith"  // Bundling ERROR

// ✅ GOOD: Build callbacks externally and pass them in
// messages_actions.ts (Node.js runtime):
const callbacks = await buildLangSmithCallbacks()

// orchestrator.ts (runtime agnostic):
generateResponse(config, history, message, callbacks)
```

**Benefits:**
- Orchestrator is runtime-agnostic
- Works in any environment
- Easy to add other tracers (Datadog, New Relic, etc.)
- Clean separation of concerns

---

## File Structure & Responsibilities

### `convex/http.ts` (V8 Runtime)
- Webhook endpoint for Telegram
- Creates/finds conversations
- Saves user messages
- Calls action to generate AI response
- Sends response back to Telegram

### `convex/messages_actions.ts` (Node.js Runtime) 🔧
```typescript
"use node";  // Required for LangSmith

export const sendAgentResponseFromWebhook = internalAction({
  handler: async (ctx, args) => {
    // Load conversation context
    const conversationData = await ctx.runQuery(/* ... */);

    // Build LangSmith callbacks (only works in Node.js runtime)
    let callbacks = undefined;
    if (process.env.LANGSMITH_TRACING === "true") {
      callbacks = await buildLangSmithCallbacks();
    }

    // Generate AI response with tracing
    const aiResult = await generateResponse(
      orchestratorConfig,
      conversationHistory,
      latestUserMessage,
      callbacks  // Pass callbacks to orchestrator
    );

    // Save response with traceId
    await ctx.runMutation(internal.messages.saveAgentResponse, {
      // ... including langsmithTraceId
    });

    return { agentMessageId, langsmithTraceId, latency };
  }
});
```

### `convex/langchain/langsmith_tracer.ts` (Node.js Runtime) 🔧
```typescript
"use node";

import { getLangchainCallbacks } from "langsmith/langchain";
import { RunCollectorCallbackHandler } from "@langchain/core/tracers/run_collector";

export async function buildLangSmithCallbacks() {
  const langsmithCallbacks = await getLangchainCallbacks();
  const runCollector = new RunCollectorCallbackHandler();
  return [...langsmithCallbacks, runCollector];
}
```

**Why separate file:**
- Isolates Node.js API usage
- Prevents bundling errors in V8 runtime files
- Single responsibility: callback construction

### `convex/langchain/orchestrator.ts` (Runtime Agnostic)
```typescript
export async function generateResponse(
  config: OrchestratorConfig,
  conversationHistory: ConversationMessage[],
  latestUserMessage: string,
  externalCallbacks?: any[]  // Accepts callbacks from caller
): Promise<GenerationResult> {
  const llm = new ChatOpenAI({
    modelName: config.modelName,
    openAIApiKey: process.env.OPENROUTER_API_KEY,
    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
    },
  });

  const systemPrompt = buildSystemPrompt(config);
  const messages = [
    new SystemMessage(systemPrompt),
    ...conversationHistory.map((msg) =>
      msg.sender === "user"
        ? new HumanMessage(msg.content)
        : new AIMessage(msg.content)
    ),
    new HumanMessage(latestUserMessage),
  ];

  // Use external callbacks if provided
  const callbacks = externalCallbacks || undefined;
  const response = await llm.invoke(messages, { callbacks });

  // Extract trace ID from callbacks
  let traceId = undefined;
  if (externalCallbacks) {
    const runCollector = externalCallbacks.find((cb) => cb.tracedRuns);
    if (runCollector?.tracedRuns) {
      traceId = runCollector.tracedRuns[0]?.id;
    }
  }

  return {
    response: response.content,
    promptTokens: response.response_metadata?.usage?.prompt_tokens || 0,
    completionTokens: response.response_metadata?.usage?.completion_tokens || 0,
    latency: Date.now() - startTime,
    modelUsed: config.modelName,
    langsmithTraceId: traceId,
  };
}
```

**Key design decisions:**
- NO LangSmith imports (runtime agnostic)
- Accepts callbacks as optional parameter
- Extracts trace ID from callback metadata
- Can work with or without tracing

---

## Environment Configuration

Required environment variables in Convex:

```bash
# LangSmith Configuration
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=lsv2_pt_xxxxxxxxxxxxx
LANGCHAIN_PROJECT=ai-agent-platform
LANGCHAIN_CALLBACKS_BACKGROUND=false

# OpenRouter Configuration
OPENROUTER_API_KEY=sk-or-xxxxxxxxxxxxx

# Telegram Configuration
TELEGRAM_BOT_TOKEN=xxxxxxxxxxxx
```

---

## LangSmith Dashboard Features

For each conversation, you can see:

### 🔍 Trace Tree
```
Chain: AI Agent Response
├─ ChatOpenAI
│  ├─ Input: [SystemMessage, HumanMessage, ...]
│  ├─ Output: "Hello! I'm doing well, thanks for asking..."
│  ├─ Tokens: 450 prompt, 85 completion
│  └─ Latency: 1.2s
└─ Total: 1.2s, 535 tokens, $0.0032
```

### 📈 Analytics
- Cost per conversation
- Most used models
- Average tokens
- P50/P95/P99 latency

### 🐛 Debugging
- View exact prompts sent
- Compare different system prompts
- Identify problematic responses
- Replay conversations

### ⭐ Feedback Loop
- Mark good/bad responses
- Annotate specific issues
- Use for fine-tuning

---

## Overall System Architecture

```
┌───────────────────────────────────────────────────────────────┐
│  FRONTEND (Next.js App Router)                                │
│  - UI for creating agents                                     │
│  - Conversation dashboard                                     │
│  - WorkOS authentication                                      │
└─────────────────────┬─────────────────────────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────────────────────────┐
│  CONVEX (Backend as a Service)                                │
│                                                                │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  V8 Runtime (queries/mutations)                       │    │
│  │  - Authentication, CRUD operations                    │    │
│  │  - Real-time reactive queries                         │    │
│  │  - Multi-tenant isolation                             │    │
│  └──────────────────────────────────────────────────────┘    │
│                                                                │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Node.js Runtime (actions "use node")                 │    │
│  │  - LLM orchestration                                  │    │
│  │  - LangSmith tracing                                  │    │
│  │  - External API calls (OpenRouter, Telegram)          │    │
│  └──────────────────────────────────────────────────────┘    │
└───────────────────────────────────────────────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────────────────────────┐
│  EXTERNAL SERVICES                                            │
│  - OpenRouter (LLM Gateway)                                   │
│  - LangSmith (Observability)                                  │
│  - Telegram Bot API                                           │
└───────────────────────────────────────────────────────────────┘
```

### Architecture Benefits

1. **Scalability**: V8 runtime is super fast, Node.js only when necessary
2. **Observability**: Complete traceability without sacrificing performance
3. **Flexibility**: Easy to change LLM providers or add new channels
4. **Multi-tenant**: Data isolation by organization
5. **Real-time**: Convex automatically syncs UI with DB

---

## Troubleshooting

### Error: "Could not resolve 'node:async_hooks'"

**Cause**: Trying to import LangSmith in a V8 runtime file.

**Solution**: Ensure:
1. LangSmith imports are ONLY in files marked with `"use node"`
2. Actions that use LangSmith tracing have `"use node"` at the top
3. Callbacks are built in Node.js runtime and passed as parameters

### Traces not appearing in LangSmith

**Check:**
1. Environment variables are set in Convex dashboard
2. `LANGSMITH_TRACING=true` (not "1" or "yes")
3. `LANGSMITH_API_KEY` is valid
4. Logs show "LangSmith tracing enabled for this request"
5. Logs show "LangSmith trace ID: <id>"

### Build succeeds but no trace ID in logs

**Check:**
1. `process.env.LANGSMITH_TRACING === "true"` condition
2. `buildLangSmithCallbacks()` is not throwing errors
3. Callbacks are being passed to `generateResponse()`
4. RunCollectorCallbackHandler is capturing runs

---

## Testing

### Test LangSmith Integration

1. Set environment variables in Convex
2. Deploy or run `npx convex dev`
3. Send a message to your Telegram bot
4. Check logs for:
   ```
   LangSmith tracing enabled for this request
   LangSmith trace ID: 12345678-1234-1234-1234-123456789abc
   ```
5. Visit LangSmith dashboard to see the trace

---

## References

- [LangSmith Documentation](https://docs.smith.langchain.com/)
- [Convex Node.js Runtime](https://docs.convex.dev/functions/runtimes)
- [LangChain Callbacks](https://js.langchain.com/docs/modules/callbacks/)
