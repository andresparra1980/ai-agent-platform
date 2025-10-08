/**
 * LangChain AI Orchestrator
 *
 * T050: Orchestrates AI model calls using LangChain and OpenRouter.
 * Manages conversation context, applies agent configuration, and generates responses.
 *
 * Phase 5: User Story 2 - AI Response Generation
 */

import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, AIMessage, SystemMessage } from "@langchain/core/messages";
import { Doc } from "../_generated/dataModel";

/**
 * Configuration for AI model calls
 */
export interface OrchestratorConfig {
  modelName: string; // OpenRouter format: "openai/gpt-4", "anthropic/claude-3-sonnet"
  temperature: number; // 0.0-1.0
  maxTokens: number; // Max response tokens
  systemPrompt: string; // Base system prompt
  language: string; // Response language (ISO code)
  personality: {
    tone: "formal" | "casual";
    verbosity: "concise" | "detailed";
  };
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
}

/**
 * Message type for conversation history
 */
export interface ConversationMessage {
  sender: "user" | "agent";
  content: string;
  timestamp: number;
}

/**
 * Result of AI generation
 */
export interface GenerationResult {
  response: string;
  promptTokens: number;
  completionTokens: number;
  latency: number;
  langsmithTraceId?: string;
  modelUsed: string;
}

/**
 * Generate AI response using LangChain and OpenRouter
 *
 * @param config - Agent configuration for this conversation
 * @param conversationHistory - Recent messages for context
 * @param latestUserMessage - The new user message to respond to
 * @returns Generation result with response and metadata
 */
export async function generateResponse(
  config: OrchestratorConfig,
  conversationHistory: ConversationMessage[],
  latestUserMessage: string
): Promise<GenerationResult> {
  const startTime = Date.now();

  try {
    // T057: Initialize ChatOpenAI with OpenRouter configuration and LangSmith tracing
    const llm = new ChatOpenAI({
      modelName: config.modelName,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      openAIApiKey: process.env.OPENROUTER_API_KEY,
      configuration: {
        baseURL: "https://openrouter.ai/api/v1",
        defaultHeaders: {
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "AI Agent Platform",
        },
      },
      // T057: LangSmith tracing configuration (if LANGSMITH_API_KEY is set)
      callbacks: process.env.LANGSMITH_API_KEY
        ? [
            // LangSmith automatically traces when LANGCHAIN_TRACING_V2=true in env
          ]
        : undefined,
    });

    // Build system prompt with agent configuration
    const systemPrompt = buildSystemPrompt(config);

    // Convert conversation history to LangChain messages
    const messages = [
      new SystemMessage(systemPrompt),
      ...conversationHistory.map((msg) =>
        msg.sender === "user"
          ? new HumanMessage(msg.content)
          : new AIMessage(msg.content)
      ),
      new HumanMessage(latestUserMessage),
    ];

    // Generate response with LangChain
    const response = await llm.invoke(messages);

    const latency = Date.now() - startTime;

    // Extract token usage from response metadata
    const promptTokens = (response as any).response_metadata?.usage?.prompt_tokens || 0;
    const completionTokens = (response as any).response_metadata?.usage?.completion_tokens || 0;

    return {
      response: response.content as string,
      promptTokens,
      completionTokens,
      latency,
      modelUsed: config.modelName,
      langsmithTraceId: undefined, // TODO (T057): Add LangSmith trace ID
    };
  } catch (error) {
    console.error("LangChain orchestration error:", error);

    // Return fallback response
    const fallbackResponse =
      config.responseTemplates?.fallback ||
      "I'm sorry, I'm having trouble processing your request right now. Please try again.";

    return {
      response: fallbackResponse,
      promptTokens: 0,
      completionTokens: 0,
      latency: Date.now() - startTime,
      modelUsed: "fallback",
    };
  }
}

/**
 * Build system prompt from agent configuration
 *
 * Combines base system prompt with personality traits, rules, and language settings
 */
function buildSystemPrompt(config: OrchestratorConfig): string {
  const parts: string[] = [];

  // Base system prompt
  parts.push(config.systemPrompt);

  // Language instruction
  parts.push(`\nYou MUST respond in ${config.language} language.`);

  // Personality traits
  if (config.personality.tone === "formal") {
    parts.push("Use a formal, professional tone in your responses.");
  } else {
    parts.push("Use a casual, friendly tone in your responses.");
  }

  if (config.personality.verbosity === "concise") {
    parts.push("Keep your responses brief and to the point.");
  } else {
    parts.push("Provide detailed, thorough responses.");
  }

  // Apply enabled rules
  if (config.rules && config.rules.length > 0) {
    parts.push("\nRules you must follow:");
    config.rules
      .filter((rule) => rule.enabled)
      .forEach((rule) => {
        parts.push(`- ${rule.value}`);
      });
  }

  return parts.join("\n");
}

/**
 * Validate and normalize model name for OpenRouter
 *
 * Ensures model name is in correct format: "provider/model-name"
 */
export function normalizeModelName(modelName: string): string {
  // If already in provider/model format, return as-is
  if (modelName.includes("/")) {
    return modelName;
  }

  // Default to OpenAI GPT-4 if no format specified
  return `openai/${modelName}`;
}
