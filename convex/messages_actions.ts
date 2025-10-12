/**
 * Message Actions (Node.js Runtime)
 *
 * Actions that require Node.js APIs (like LangSmith tracing).
 * Separated from mutations to use "use node" directive.
 */

"use node";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  notFoundError,
  validationError,
} from "./lib/errors";
import { generateResponse } from "./langchain/orchestrator";
import { loadConversationContext, validateContextWindowSize } from "./langchain/memory";
import { loadAgentConfig } from "./langchain/config_loader";
import { buildLangSmithCallbacks } from "./langchain/langsmith_tracer";

/**
 * Internal action for generating AI responses from webhooks (no auth required)
 * Actions can call external APIs (OpenRouter) and use Node.js APIs (LangSmith)
 */
export const sendAgentResponseFromWebhook = internalAction({
  args: {
    organizationId: v.string(),
    conversationId: v.string(),
    userMessageId: v.string(),
  },
  handler: async (ctx, args) => {
    // Query conversation data via internal query
    const conversationData = await ctx.runQuery(internal.messages.getConversationForAI, {
      organizationId: args.organizationId,
      conversationId: args.conversationId,
    });

    if (!conversationData) {
      throw notFoundError("Conversation not found");
    }

    const { conversation, agent, config, messages } = conversationData;

    // Get recent messages for context
    const contextWindowSize = validateContextWindowSize(
      config.config.memory.contextWindowSize || 10
    );

    const allMessages = messages.map((msg: any) => ({
      sender: msg.sender,
      content: msg.content,
      timestamp: msg.timestamp,
    }));

    allMessages.sort((a: any, b: any) => a.timestamp - b.timestamp);

    const conversationHistory = loadConversationContext(allMessages, contextWindowSize);

    // Get the LATEST user message (last in the array, since sorted oldest first)
    const userMessages = conversationHistory.filter((msg) => msg.sender === "user");
    const latestUserMessage = userMessages[userMessages.length - 1]?.content;
    if (!latestUserMessage) {
      throw validationError("No user message found in conversation");
    }

    const orchestratorConfig = loadAgentConfig(config);

    // Build LangSmith callbacks if tracing is enabled (Node.js runtime)
    let callbacks = undefined;
    if (process.env.LANGSMITH_TRACING === "true") {
      try {
        callbacks = await buildLangSmithCallbacks();
        console.log("LangSmith tracing enabled for this request");
      } catch (error) {
        console.log("LangSmith tracing failed, continuing without tracing:", error);
      }
    }

    // Call external API (OpenRouter via LangChain)
    const aiResult = await generateResponse(
      orchestratorConfig,
      conversationHistory.slice(0, -1),
      latestUserMessage,
      callbacks
    );

    const responseTime = Date.now();
    const agentMessageId = `msg_${args.conversationId}_${responseTime}_agent`;

    // Save response via mutation
    await ctx.runMutation(internal.messages.saveAgentResponse, {
      organizationId: args.organizationId,
      conversationId: args.conversationId,
      agentMessageId,
      content: aiResult.response,
      timestamp: responseTime,
      modelUsed: aiResult.modelUsed,
      promptTokens: aiResult.promptTokens,
      completionTokens: aiResult.completionTokens,
      latency: aiResult.latency,
      langsmithTraceId: aiResult.langsmithTraceId,
      avgResponseTime: conversation.avgResponseTime,
      messageCount: conversation.messageCount,
    });

    return {
      agentMessageId,
      langsmithTraceId: aiResult.langsmithTraceId,
      latency: aiResult.latency,
    };
  },
});
